import { createClient } from 'jsr:@supabase/supabase-js@2'
import opentype from 'npm:opentype.js@1.3.4'
import { initWasm, Resvg } from 'npm:@resvg/resvg-wasm@2.6.2'
import jpeg from 'npm:jpeg-js@0.4.4'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const SITE_URL = (Deno.env.get('SITE_URL') || 'https://digimadan.com').replace(/\/$/, '')
const BUCKET = 'social-cards'
const API_VER = 'v21.0'
const VAZIR_URL = 'https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/ttf/Vazirmatn-Bold.ttf'
// اگر فایل فونت B Koodak با این نام در باکت social-cards آپلود شود، کارت‌ها با آن ساخته می‌شوند
const CUSTOM_FONT_PATH = 'fonts/BKoodak.ttf'

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
}
function json(b: unknown, s = 200) {
  return new Response(JSON.stringify(b), { status: s, headers: { ...cors(), 'Content-Type': 'application/json' } })
}

const CATEGORY_FA: Record<string, string> = {
  mineral_materials: 'مواد معدنی',
  mines: 'معادن',
  exploration_extraction: 'اکتشاف و استخراج',
  partnership_investment: 'مشارکت و سرمایه‌گذاری',
  mining_machinery: 'ماشین‌آلات معدنی',
}

function money(v: unknown) {
  if (v == null) return null
  return Number(v).toLocaleString('fa-IR') + ' تومان'
}
function clip(s: unknown, n: number) {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t
}
function jalaliToday() {
  return new Date().toLocaleDateString('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Tehran' })
}

// ================= فونت‌ها و موتور رندر =================
let wasmReady: Promise<void> | null = null
async function ensureWasm() {
  if (!wasmReady) wasmReady = initWasm(fetch('https://unpkg.com/@resvg/resvg-wasm@2.6.2/index_bg.wasm'))
  await wasmReady
}

let MAIN: any = null, FALL: any = null, mainIsCustom = false, lastCustomCheck = 0
async function loadFonts() {
  if (!FALL) {
    const r = await fetch(VAZIR_URL)
    if (!r.ok) throw new Error('font load failed: ' + r.status)
    FALL = opentype.parse(await r.arrayBuffer())
  }
  if (!MAIN || (!mainIsCustom && Date.now() - lastCustomCheck > 60_000)) {
    lastCustomCheck = Date.now()
    try {
      const r = await fetch(`${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${CUSTOM_FONT_PATH}`)
      if (r.ok) { MAIN = opentype.parse(await r.arrayBuffer()); mainIsCustom = true }
    } catch { /* فونت سفارشی موجود نیست */ }
    if (!MAIN) MAIN = FALL
  }
}

let logoCache: string | null | undefined
async function logoUri() {
  if (logoCache !== undefined) return logoCache
  try {
    const r = await fetch(`${SITE_URL}/links-logo.png`)
    if (r.ok && (r.headers.get('content-type') || '').includes('image')) {
      logoCache = await toDataUri(new Uint8Array(await r.arrayBuffer()), 'image/png')
    } else logoCache = null
  } catch { logoCache = null }
  return logoCache
}

async function toDataUri(buf: Uint8Array, ct: string) {
  let bin = ''
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return `data:${ct};base64,${btoa(bin)}`
}

async function photoDataUri(url?: string | null) {
  if (!url) return null
  try {
    const r = await fetch(url)
    if (!r.ok) return null
    const ct = (r.headers.get('content-type') || '').split(';')[0]
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(ct)) return null
    const buf = new Uint8Array(await r.arrayBuffer())
    if (buf.length > 8_000_000) return null
    return await toDataUri(buf, ct)
  } catch { return null }
}

// ---------- چیدمان راست‌به‌چپ: حروف مستقیماً به صورت مسیر رسم می‌شوند ----------
// ترتیب کلمات و چینش را خودمان تعیین می‌کنیم چون موتورهای متنی ساده فارسی را برعکس می‌چینند.
const ZW = '\u200c'
const supports = (f: any, s: string) => [...s].every((c) => c === ZW || /\s/.test(c) || f.charToGlyphIndex(c) !== 0)
const fontFor = (w: string) => (supports(MAIN, w) ? MAIN : FALL)
const wid = (w: string, size: number) =>
  w.split(ZW).reduce((a, p) => a + (p ? fontFor(p).getAdvanceWidth(p, size) : 0), 0)
const spaceW = (size: number) => MAIN.getAdvanceWidth(' ', size)
const lineWidth = (words: string[], size: number) =>
  words.reduce((a, w, i) => a + wid(w, size) + (i ? spaceW(size) : 0), 0)
const base = (cy: number, size: number) => cy + ((MAIN.ascender + MAIN.descender) / 2) * (size / MAIN.unitsPerEm)

function wrap(text: unknown, size: number, maxW: number, maxLines: number) {
  const words = String(text ?? '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
  const sp = spaceW(size)
  let lines: string[][] = [], cur: string[] = [], curW = 0
  for (const w of words) {
    const ww = wid(w, size)
    if (!cur.length) { cur = [w]; curW = ww }
    else if (curW + sp + ww <= maxW) { cur.push(w); curW += sp + ww }
    else { lines.push(cur); cur = [w]; curW = ww }
  }
  if (cur.length) lines.push(cur)
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines)
    const last = lines[maxLines - 1]
    while (last.length > 1 && lineWidth(last, size) + sp + wid('…', size) > maxW) last.pop()
    last.push('…')
  }
  return lines
}

// یک خط از لبه راست شروع می‌شود و کلمه اول سمت راست است
function lineRight(words: string[], size: number, xr: number, cy: number) {
  const sp = spaceW(size)
  let x = xr, d = ''
  for (const w of words) {
    for (const p of w.split(ZW)) {
      if (!p) continue
      const f = fontFor(p)
      x -= f.getAdvanceWidth(p, size)
      d += f.getPath(p, x, base(cy, size), size).toPathData(1)
    }
    x -= sp
  }
  return d
}

const W = 1080, H = 1350, M = 44, P = 40

function buildCardSvg(ad: any, photoUri: string | null, logo: string | null, variant: 'cover' | 'detail' = 'cover') {
  const isBuy = ad.ad_type === 'buy'
  const INNER = W - 2 * M - 2 * P
  const XR = W - M - P, XL = M + P
  const out: string[] = []

  const chipsSrc = [
    CATEGORY_FA[ad.category] || null, ad.mineral_type, ad.machine_type, ad.province,
    ad.tonnage != null ? `${Number(ad.tonnage).toLocaleString('fa-IR')} تن` : null,
  ].filter(Boolean).slice(0, 4) as string[]

  const titleSize = 54, titleLH = 86
  const titleLines = wrap(ad.title, titleSize, INNER, 2)
  const chipSize = 30, chipH = 56, chipGap = 12, chipPad = 24
  const chipRows: { text: string; w: number }[][] = []
  { let row: { text: string; w: number }[] = [], rw = 0
    for (const c of chipsSrc) {
      const cw = lineWidth(c.split(' '), chipSize) + 2 * chipPad
      if (row.length && rw + chipGap + cw > INNER) { chipRows.push(row); row = []; rw = 0 }
      row.push({ text: c, w: cw }); rw += (row.length > 1 ? chipGap : 0) + cw
    }
    if (row.length) chipRows.push(row) }
  const descSize = 31, descLH = 58
  const descLines = ad.description ? wrap(ad.description, descSize, INNER, 3) : []

  const titleH = titleLines.length * titleLH
  const chipsH = chipRows.length ? chipRows.length * chipH + (chipRows.length - 1) * chipGap : 0
  const descH = descLines.length * descLH
  const panelH = 34 + titleH + (chipsH ? 16 + chipsH : 0) + (descH ? 18 + descH : 0) + 20 + 2 + 16 + 40 + 24
  const panelY = H - M - panelH

  out.push(`<defs>
  <linearGradient id="ov" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0a0805" stop-opacity="0.32"/><stop offset="0.2" stop-color="#0a0805" stop-opacity="0"/>
    <stop offset="0.5" stop-color="#0a0805" stop-opacity="0"/><stop offset="1" stop-color="#0a0805" stop-opacity="0.2"/>
  </linearGradient>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b4a1a"/><stop offset="1" stop-color="#1f160b"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d56a"/><stop offset="1" stop-color="#c9a02a"/></linearGradient>
</defs>`)
  out.push(photoUri
    ? `<image href="${photoUri}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect width="${W}" height="${H}" fill="url(#bg)"/>`)
  out.push(`<rect width="${W}" height="${H}" fill="url(#ov)"/>`)
  if (variant === 'detail') {
    const words = ['جزئیات', 'آگهی'], size = 30
    const bw = lineWidth(words, size) + 58, bh = 64, bx = W - M - bw, by = M + 88
    out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="32" fill="#c76231" fill-opacity="0.92"/>`)
    out.push(`<path d="${lineRight(words, size, bx + bw - 29, by + bh / 2)}" fill="#ffffff"/>`)
  }

  { const words = ['آگهی', isBuy ? 'خرید' : 'فروش'], size = 38
    const bw = lineWidth(words, size) + 68, bh = 76, bx = W - M - bw, by = M
    out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="38" fill="${isBuy ? '#2f9e5b' : 'url(#gold)'}"/>`)
    out.push(`<path d="${lineRight(words, size, bx + bw - 34, by + bh / 2)}" fill="${isBuy ? '#ffffff' : '#2a1f08'}"/>`) }

  { const words = ['دیجی‌معدن'], size = 36, bh = 76
    const bw = (logo ? 12 + 56 + 14 : 28) + lineWidth(words, size) + 28, bx = M, by = M
    out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="38" fill="#14100c" fill-opacity="0.55" stroke="#f0d56a" stroke-opacity="0.55" stroke-width="2"/>`)
    if (logo) out.push(`<image href="${logo}" x="${bx + bw - 12 - 56}" y="${by + 10}" width="56" height="56"/>`)
    out.push(`<path d="${lineRight(words, size, bx + bw - (logo ? 12 + 56 + 14 : 28), by + bh / 2)}" fill="#f6dd84"/>`) }

  out.push(`<rect x="${M}" y="${panelY}" width="${W - 2 * M}" height="${panelH}" rx="40" fill="#120e0a" fill-opacity="0.52" stroke="#f0d56a" stroke-opacity="0.5" stroke-width="2"/>`)
  let y = panelY + 34
  titleLines.forEach((ln, i) => out.push(`<path d="${lineRight(ln, titleSize, XR, y + i * titleLH + titleLH / 2)}" fill="#ffffff"/>`))
  y += titleH
  if (chipRows.length) {
    y += 16
    chipRows.forEach((row, ri) => {
      let x = XR
      for (const c of row) {
        const cy0 = y + ri * (chipH + chipGap)
        out.push(`<rect x="${x - c.w}" y="${cy0}" width="${c.w}" height="${chipH}" rx="${chipH / 2}" fill="#f0d56a" fill-opacity="0.16" stroke="#f0d56a" stroke-opacity="0.55" stroke-width="2"/>`)
        out.push(`<path d="${lineRight(c.text.split(' '), chipSize, x - chipPad, cy0 + chipH / 2)}" fill="#f6dd84"/>`)
        x -= c.w + chipGap
      }
    })
    y += chipsH
  }
  if (descLines.length) {
    y += 18
    descLines.forEach((ln, i) => out.push(`<path d="${lineRight(ln, descSize, XR, y + i * descLH + descLH / 2)}" fill="#f0e6d2"/>`))
    y += descH
  }
  y += 20
  out.push(`<rect x="${XL}" y="${y}" width="${INNER}" height="2" fill="#f0d56a" fill-opacity="0.28"/>`)
  y += 2 + 16
  out.push(`<path d="${lineRight(jalaliToday().split(' '), 28, XR, y + 20)}" fill="#e2d3b0"/>`)
  out.push(`<path d="${FALL.getPath('digimadan.com', XL, base(y + 20, 28), 28).toPathData(1)}" fill="#e2d3b0"/>`)

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out.join('\n')}</svg>`
}

async function renderCard(ad: any, imageIndex = 0, variant: 'cover' | 'detail' = 'cover'): Promise<Uint8Array> {
  const imageUrl = ad.images?.[imageIndex] || ad.images?.[0] || null
  const [photo, logo] = await Promise.all([photoDataUri(imageUrl), logoUri(), loadFonts(), ensureWasm()])
  const svg = buildCardSvg(ad, photo, logo, variant)
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: W }, background: '#14100c' }).render()
  return jpeg.encode({ data: img.pixels, width: img.width, height: img.height }, 90).data as Uint8Array
}

async function uploadCard(supabase: any, path: string, bytes: Uint8Array) {
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg', upsert: true })
  if (error) throw new Error('upload failed: ' + error.message)
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}?v=${Date.now()}`
}

// ================= کپشن =================
function buildCaption(ad: any, footer?: string | null) {
  const isBuy = ad.ad_type === 'buy'
  const lines: string[] = [isBuy ? '🟢 آگهی خرید' : '🟠 آگهی فروش', '', ad.title, '']
  const facts: [string, unknown][] = [
    ['دسته‌بندی', CATEGORY_FA[ad.category] || ad.category],
    ['نوع ماده', ad.mineral_type],
    ['نوع ماشین‌آلات', ad.machine_type],
    ['استان', ad.province],
    ['تناژ', ad.tonnage != null ? `${Number(ad.tonnage).toLocaleString('fa-IR')} تن` : null],
    ['عیار', ad.ore_grade],
    ['قیمت', money(ad.base_price)],
  ]
  for (const [k, v] of facts) if (v) lines.push(`• ${k}: ${v}`)
  if (ad.description) lines.push('', clip(ad.description, 350))
  lines.push('', '🔗 مشاهده کامل آگهی در سایت دیجی‌معدن:', `${SITE_URL}/ads/${ad.id}`)
  if (footer) lines.push('', footer)
  const tag = (s: unknown) => '#' + String(s).trim().replace(/[\s‌]+/g, '_').replace(/[^\p{L}\p{N}_]/gu, '')
  const tags = ['دیجی_معدن', 'معدن', isBuy ? 'خرید_مواد_معدنی' : 'فروش_مواد_معدنی']
  const cat = CATEGORY_FA[ad.category]
  if (cat) tags.push(cat.replace(/\s+/g, '_'))
  if (ad.mineral_type) tags.push(String(ad.mineral_type).replace(/\s+/g, '_'))
  if (ad.province) tags.push(String(ad.province).replace(/\s+/g, '_'))
  lines.push('', [...new Set(tags)].map(tag).join(' '))
  return lines.join('\n').slice(0, 2200)
}

// ================= Instagram Graph API =================
async function ig(host: string, path: string, params: Record<string, string>, method = 'POST') {
  const url = new URL(`https://${host}/${API_VER}/${path}`)
  const init: RequestInit = { method }
  if (method === 'GET') for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  else {
    init.headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
    init.body = new URLSearchParams(params).toString()
  }
  const r = await fetch(url, init)
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.error) throw new Error(j.error?.message || `Instagram API ${r.status}`)
  return j
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() })
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

  let body: any
  try { body = await req.json() } catch { return json({ error: 'bad body' }, 400) }
  const { kind, refId } = body

  const { data: cfg } = await supabase.from('instagram_config').select('*').limit(1).maybeSingle()

  if (kind === 'test') {
    if (!cfg?.ig_user_id || !cfg?.access_token) return json({ error: 'شناسه حساب یا توکن اینستاگرام ثبت نشده است.' }, 400)
    try {
      const r = await ig(cfg.api_host, cfg.ig_user_id, { fields: 'username', access_token: cfg.access_token }, 'GET')
      return json({ ok: true, username: r.username })
    } catch (e) { return json({ error: String((e as Error).message) }, 400) }
  }

  if (kind !== 'ad' && kind !== 'preview') return json({ error: 'invalid kind' }, 400)
  if (!refId) return json({ error: 'refId required' }, 400)

  const { data: ad } = await supabase.from('ads').select('*').eq('id', refId).maybeSingle()
  if (!ad) return json({ error: 'ad not found' }, 404)
  if (!['published', 'live'].includes(ad.status)) return json({ ok: true, skipped: 'not_published' })

  if (kind === 'preview') {
    try {
      const [cover, detail] = await Promise.all([renderCard(ad, 0, 'cover'), renderCard(ad, 1, 'detail')])
      const [url, url2] = await Promise.all([
        uploadCard(supabase, `previews/${ad.id}-1.jpg`, cover),
        uploadCard(supabase, `previews/${ad.id}-2.jpg`, detail),
      ])
      return json({ ok: true, urls: [url, url2], url, url2, caption: buildCaption(ad, cfg?.caption_footer), font: mainIsCustom ? 'custom' : 'default' })
    } catch (e) { return json({ error: String((e as Error).message) }, 500) }
  }

  if (!cfg?.is_enabled || !cfg?.ig_user_id || !cfg?.access_token) return json({ ok: true, skipped: 'instagram_disabled' })
  if (!cfg.post_new_ads) return json({ ok: true, skipped: 'ads_disabled' })

  const { data: row, error: lockErr } = await supabase
    .from('instagram_posts').insert([{ kind: 'ad', ref_id: ad.id, status: 'processing' }]).select('id').single()
  if (lockErr) return json({ ok: true, skipped: 'already_posted_or_processing' })

  try {
    const [cover, detail] = await Promise.all([renderCard(ad, 0, 'cover'), renderCard(ad, 1, 'detail')])
    const [cardUrl, cardUrl2] = await Promise.all([
      uploadCard(supabase, `cards/${ad.id}-1.jpg`, cover),
      uploadCard(supabase, `cards/${ad.id}-2.jpg`, detail),
    ])
    const caption = buildCaption(ad, cfg.caption_footer)
    const children = []
    for (const imageUrl of [cardUrl, cardUrl2]) {
      const child = await ig(cfg.api_host, `${cfg.ig_user_id}/media`, { image_url: imageUrl, is_carousel_item: 'true', access_token: cfg.access_token })
      children.push(child.id)
    }
    const c = await ig(cfg.api_host, `${cfg.ig_user_id}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption, access_token: cfg.access_token })

    let ready = false
    for (let i = 0; i < 18; i++) {
      const st = await ig(cfg.api_host, c.id, { fields: 'status_code', access_token: cfg.access_token }, 'GET')
      if (st.status_code === 'FINISHED') { ready = true; break }
      if (st.status_code === 'ERROR' || st.status_code === 'EXPIRED') throw new Error('Instagram media status: ' + st.status_code)
      await new Promise((r) => setTimeout(r, 2500))
    }
    if (!ready) throw new Error('Instagram carousel not ready in time')

    const published = await ig(cfg.api_host, `${cfg.ig_user_id}/media_publish`, { creation_id: c.id, access_token: cfg.access_token })
    await supabase.from('instagram_posts').update({ status: 'sent', media_id: published.id, card_url: cardUrl, card_url_2: cardUrl2, caption }).eq('id', row.id)
    return json({ ok: true, mediaId: published.id, urls: [cardUrl, cardUrl2], caption })
  } catch (e) {
    const msg = String((e as Error).message || e).slice(0, 500)
    await supabase.from('instagram_posts').update({ status: 'failed', error_text: msg }).eq('id', row.id)
    return json({ error: msg }, 400)
  }
})
