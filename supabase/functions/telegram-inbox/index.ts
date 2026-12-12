import { createClient } from 'jsr:@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const PHOTO_BUCKET = 'saved-photos'
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const SIGNED_URL_TTL_SECONDS = 3600

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function randomSecret(bytes = 32) {
  const data = new Uint8Array(bytes)
  crypto.getRandomValues(data)
  return bytesToHex(data)
}

function randomPairCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const data = new Uint8Array(8)
  crypto.getRandomValues(data)
  return [...data].map((b) => alphabet[b % alphabet.length]).join('')
}

async function getSettings() {
  const { data, error } = await supabase
    .from('telegram_inbox_settings')
    .select('id,owner_telegram_user_id,owner_telegram_chat_id,pairing_code_hash,pairing_expires_at,webhook_secret_hash,trigger_webhook_url,admin_token_hash')
    .eq('id', true)
    .limit(1)
    .maybeSingle()
  if (error || !data) throw new Error('inbox settings unavailable')
  return data
}

async function getBotConfig() {
  const { data, error } = await supabase
    .from('telegram_config')
    .select('bot_token,is_enabled')
    .limit(1)
    .maybeSingle()
  if (error || !data?.bot_token || !data.is_enabled) throw new Error('telegram bot is not enabled')
  return { token: data.bot_token as string }
}

async function telegramApi(token: string, method: string, payload?: unknown) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: payload === undefined ? 'GET' : 'POST',
    headers: payload === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.ok) {
    throw new Error(`telegram_${method}_failed`)
  }
  return result
}

async function sendTelegramText(token: string, chatId: number, text: string) {
  try {
    await telegramApi(token, 'sendMessage', { chat_id: chatId, text })
  } catch {
    // A user-facing reply is best effort; never log bot credentials or Telegram responses.
  }
}

function endpointUrl() {
  return `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/telegram-inbox`
}

function safeWebhookSummary(url: string) {
  try {
    const parsed = new URL(url)
    return { host: parsed.host, path: parsed.pathname }
  } catch {
    return { host: '', path: '' }
  }
}

async function adminAction(req: Request, body: Record<string, unknown>, settings: Record<string, any>) {
  const presented = req.headers.get('x-inbox-admin') || ''
  const presentedHash = await sha256(presented)
  if (!presented || !constantTimeEqual(presentedHash, settings.admin_token_hash)) {
    return json({ error: 'unauthorized' }, 401)
  }

  const action = String(body.adminAction || '')
  const { token } = await getBotConfig()

  if (action === 'status' || action === 'inspect') {
    const info = await telegramApi(token, 'getWebhookInfo')
    const registeredUrl = String(info.result?.url || '')
    const summary = safeWebhookSummary(registeredUrl)
    return json({
      ok: true,
      webhookSet: Boolean(registeredUrl),
      pointsToThisFunction: registeredUrl === endpointUrl(),
      currentWebhookHost: summary.host || null,
      currentWebhookPath: summary.path || null,
      pendingUpdateCount: Number(info.result?.pending_update_count || 0),
      ownerPaired: Boolean(settings.owner_telegram_user_id && settings.owner_telegram_chat_id),
    })
  }

  if (action === 'configure') {
    const triggerUrl = String(body.triggerWebhookUrl || '')
    let parsedTrigger: URL
    try { parsedTrigger = new URL(triggerUrl) } catch { return json({ error: 'invalid_trigger_url' }, 400) }
    if (parsedTrigger.protocol !== 'https:') return json({ error: 'https_required' }, 400)

    const info = await telegramApi(token, 'getWebhookInfo')
    const currentUrl = String(info.result?.url || '')
    const ownUrl = endpointUrl()
    if (currentUrl && currentUrl !== ownUrl) {
      const summary = safeWebhookSummary(currentUrl)
      return json({
        error: 'existing_webhook_not_replaced',
        currentWebhookHost: summary.host || null,
        currentWebhookPath: summary.path || null,
      }, 409)
    }

    if (currentUrl === ownUrl && settings.webhook_secret_hash) {
      const { error } = await supabase
        .from('telegram_inbox_settings')
        .update({ trigger_webhook_url: triggerUrl, updated_at: new Date().toISOString() })
        .eq('id', true)
      if (error) return json({ error: 'settings_update_failed' }, 500)
      return json({ ok: true, alreadyConfigured: true })
    }

    const secret = randomSecret(32)
    const secretHash = await sha256(secret)
    const { error: updateError } = await supabase
      .from('telegram_inbox_settings')
      .update({
        webhook_secret_hash: secretHash,
        trigger_webhook_url: triggerUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', true)
    if (updateError) return json({ error: 'settings_update_failed' }, 500)

    try {
      await telegramApi(token, 'setWebhook', {
        url: ownUrl,
        secret_token: secret,
        allowed_updates: ['message'],
        drop_pending_updates: false,
      })
    } catch {
      await supabase.from('telegram_inbox_settings')
        .update({ webhook_secret_hash: null, trigger_webhook_url: null, updated_at: new Date().toISOString() })
        .eq('id', true)
      return json({ error: 'telegram_webhook_registration_failed' }, 502)
    }

    return json({ ok: true, webhookSet: true })
  }

  if (action === 'pairing_code') {
    if (settings.owner_telegram_user_id && settings.owner_telegram_chat_id) {
      return json({ error: 'owner_already_paired' }, 409)
    }
    const code = randomPairCode()
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()
    const { error } = await supabase
      .from('telegram_inbox_settings')
      .update({
        pairing_code_hash: await sha256(code),
        pairing_expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', true)
    if (error) return json({ error: 'pairing_code_create_failed' }, 500)
    return json({ ok: true, pairingCode: code, expiresAt })
  }

  return json({ error: 'unknown_admin_action' }, 400)
}

function imageMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png'
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp'
  return null
}

function imageExtension(mime: string) {
  if (mime === 'image/jpeg') return 'jpg'
  if (mime === 'image/png') return 'png'
  return 'webp'
}

async function handlePairing(token: string, settings: Record<string, any>, message: any) {
  const match = String(message.text || '').trim().match(/^\/pair(?:@digimadanbot)?\s+([A-Za-z0-9]+)$/i)
  if (!match || message.chat?.type !== 'private' || !message.from?.id || !message.chat?.id) return false

  const code = match[1].toUpperCase()
  const notExpired = settings.pairing_expires_at && Date.parse(settings.pairing_expires_at) > Date.now()
  const codeHash = await sha256(code)
  if (!settings.pairing_code_hash || !notExpired || !constantTimeEqual(codeHash, settings.pairing_code_hash)) {
    await sendTelegramText(token, Number(message.chat.id), 'کد جفت‌سازی نامعتبر یا منقضی شده است. از Manus یک کد تازه بگیرید.')
    return true
  }

  const { error } = await supabase
    .from('telegram_inbox_settings')
    .update({
      owner_telegram_user_id: Number(message.from.id),
      owner_telegram_chat_id: Number(message.chat.id),
      pairing_code_hash: null,
      pairing_expires_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', true)
  if (error) {
    await sendTelegramText(token, Number(message.chat.id), 'جفت‌سازی انجام نشد. لطفاً دوباره از Manus اقدام کنید.')
    return true
  }

  await sendTelegramText(token, Number(message.chat.id), 'حساب شما با موفقیت جفت شد. از این به بعد عکس را همراه عنوان و دستور در کپشن همان پیام بفرستید؛ تصویر خصوصی ذخیره و برای پردازش به Manus فرستاده می‌شود.')
  return true
}

async function handleTelegramUpdate(body: Record<string, any>, settings: Record<string, any>, token: string) {
  const message = body.message
  if (!message || message.chat?.type !== 'private') return

  if (await handlePairing(token, settings, message)) return

  if (String(message.text || '').trim() === '/start' && !settings.owner_telegram_user_id) {
    await sendTelegramText(token, Number(message.chat.id), 'برای فعال‌سازی خصوصی، کد یک‌بارمصرف را از Manus بگیرید و با دستور /pair کد آن را ارسال کنید.')
    return
  }

  const isOwner = Number(message.from?.id) === Number(settings.owner_telegram_user_id) &&
    Number(message.chat?.id) === Number(settings.owner_telegram_chat_id)
  if (!isOwner) return

  const photo = Array.isArray(message.photo) && message.photo.length
    ? message.photo[message.photo.length - 1]
    : (message.document?.mime_type?.startsWith('image/') ? message.document : null)

  if (!photo?.file_id) {
    if (message.text && !String(message.text).startsWith('/')) {
      await sendTelegramText(token, Number(message.chat.id), 'برای ذخیره، عکس را همراه عنوان یا دستور در کپشن همان پیام بفرستید.')
    }
    return
  }

  const updateId = Number(body.update_id)
  const messageId = Number(message.message_id)
  if (!Number.isSafeInteger(updateId) || !Number.isSafeInteger(messageId)) return

  const { data: existing, error: lookupError } = await supabase
    .from('saved_photos')
    .select('id')
    .eq('telegram_update_id', updateId)
    .limit(1)
    .maybeSingle()
  if (lookupError) throw new Error('saved_photo_lookup_failed')
  if (existing) return

  const fileInfo = await telegramApi(token, 'getFile', { file_id: photo.file_id })
  const filePath = String(fileInfo.result?.file_path || '')
  if (!filePath) throw new Error('telegram_file_path_missing')

  const downloadUrl = `https://api.telegram.org/file/bot${token}/${filePath}`
  const downloaded = await fetch(downloadUrl)
  if (!downloaded.ok) throw new Error('telegram_file_download_failed')

  const sizeHeader = Number(downloaded.headers.get('content-length') || 0)
  if (sizeHeader > MAX_PHOTO_BYTES) {
    await sendTelegramText(token, Number(message.chat.id), 'حجم عکس بیش از حد مجاز است. لطفاً تصویر کوچک‌تری بفرستید.')
    return
  }

  const arrayBuffer = await downloaded.arrayBuffer()
  if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_PHOTO_BYTES) {
    await sendTelegramText(token, Number(message.chat.id), 'حجم عکس بیش از حد مجاز است یا فایل خالی است.')
    return
  }

  const bytes = new Uint8Array(arrayBuffer)
  const mime = imageMime(bytes)
  if (!mime) {
    await sendTelegramText(token, Number(message.chat.id), 'فقط عکس‌های JPEG، PNG یا WebP پذیرفته می‌شوند.')
    return
  }

  const caption = String(message.caption || '').trim().slice(0, 4000)
  const title = (caption.split(/\r?\n/, 1)[0] || 'عکس بدون عنوان').trim().slice(0, 300)
  const storagePath = `${Number(message.from.id)}/${updateId}-${crypto.randomUUID()}.${imageExtension(mime)}`

  const { error: uploadError } = await supabase.storage.from(PHOTO_BUCKET).upload(storagePath, arrayBuffer, {
    contentType: mime,
    upsert: false,
  })
  if (uploadError) throw new Error('saved_photo_upload_failed')

  const { data: saved, error: insertError } = await supabase
    .from('saved_photos')
    .insert({
      telegram_update_id: updateId,
      telegram_message_id: messageId,
      telegram_user_id: Number(message.from.id),
      telegram_chat_id: Number(message.chat.id),
      title,
      caption,
      storage_path: storagePath,
      mime_type: mime,
      file_size_bytes: arrayBuffer.byteLength,
      dispatch_status: 'pending',
    })
    .select('id')
    .single()

  if (insertError || !saved?.id) {
    await supabase.storage.from(PHOTO_BUCKET).remove([storagePath])
    if (insertError?.code === '23505') return
    throw new Error('saved_photo_record_failed')
  }

  let dispatched = false
  let dispatchError: string | null = null
  if (settings.trigger_webhook_url) {
    const { data: signed, error: signedError } = await supabase.storage
      .from(PHOTO_BUCKET)
      .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS)
    if (signedError || !signed?.signedUrl) {
      dispatchError = 'signed_url_failed'
    } else {
      const imageUrl = new URL(signed.signedUrl, SUPABASE_URL).toString()
      try {
        const triggerResponse = await fetch(settings.trigger_webhook_url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': String(updateId),
          },
          body: JSON.stringify({
            batch_key: String(message.chat.id),
            photo_id: saved.id,
            title,
            caption,
            image_url: imageUrl,
            mime_type: mime,
            received_at: new Date().toISOString(),
          }),
        })
        dispatched = triggerResponse.ok
        if (!dispatched) dispatchError = `trigger_http_${triggerResponse.status}`
      } catch {
        dispatchError = 'trigger_unreachable'
      }
    }
  } else {
    dispatchError = 'trigger_not_configured'
  }

  await supabase
    .from('saved_photos')
    .update({ dispatch_status: dispatched ? 'sent' : 'failed', dispatch_error: dispatchError })
    .eq('id', saved.id)

  if (dispatched) {
    await sendTelegramText(token, Number(message.chat.id), `عکس «${title}» به‌صورت خصوصی در Saved Photos ذخیره شد و برای پردازش به Manus فرستاده شد.`)
  } else {
    await sendTelegramText(token, Number(message.chat.id), `عکس «${title}» به‌صورت خصوصی ذخیره شد، اما فعلاً به Manus نرسید. در همین گفتگوی Manus وضعیت را پیگیری می‌کنم.`)
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  let body: Record<string, any>
  try { body = await req.json() } catch { return json({ error: 'invalid_json' }, 400) }

  try {
    const settings = await getSettings()

    if (typeof body.adminAction === 'string') {
      return await adminAction(req, body, settings)
    }

    const presentedSecret = req.headers.get('x-telegram-bot-api-secret-token') || ''
    const presentedHash = await sha256(presentedSecret)
    if (!settings.webhook_secret_hash || !constantTimeEqual(presentedHash, settings.webhook_secret_hash)) {
      return json({ error: 'unauthorized' }, 401)
    }

    const { token } = await getBotConfig()
    await handleTelegramUpdate(body, settings, token)
    return json({ ok: true })
  } catch {
    // Keep exception messages, Telegram API responses and secret values out of logs and responses.
    return json({ error: 'telegram_inbox_failed' }, 500)
  }
})
