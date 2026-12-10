import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json; charset=utf-8",
}

const DEFAULT_SOURCE_URL = "https://t.me/s/mesmarkett?before=28654"
const OCR_URL = Deno.env.get("OCR_API_URL") || "https://api.ocr.space/parse/imageurl"

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers })
}

function normalizeDigits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
}

function normalizeText(value: string) {
  return normalizeDigits(value)
    .replace(/٬/g, ",")
    .replace(/٫/g, ".")
    .replace(/\u200c/g, " ")
    .replace(/[\u0640]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function numberFrom(value: string) {
  const number = Number(value.replace(/,/g, "").replace(/\s/g, ""))
  return Number.isFinite(number) ? number : null
}

function materialFor(line: string) {
  const aliases: Array<[string, string]> = [
    ["مس", "مس"], ["طلا", "طلا"], ["روی", "روی"], ["سرب", "سرب"],
    ["منگنز", "منگنز"], ["نقره", "نقره"], ["کروم", "کروم"], ["آهن", "آهن"],
  ]
  return aliases.find(([alias]) => line.includes(alias))?.[1] || null
}

function productTypeFor(line: string) {
  if (line.includes("کنسانتره")) return "کنسانتره"
  if (line.includes("کلوخه")) return "کلوخه"
  if (line.includes("خاک")) return "خاک"
  return "مواد معدنی"
}

function parseRows(rawText: string) {
  const rows: Array<Record<string, unknown>> = []
  for (const originalLine of rawText.split(/\r?\n/)) {
    const line = normalizeText(originalLine)
    if (!line || line.length < 4) continue
    const material = materialFor(line)
    if (!material) continue

    const gradeMatch = line.match(/(\d+(?:\.\d+)?)\s*(%|درصد|گرم(?:\s*بر\s*تن)?)/i)
    const numbers = [...line.matchAll(/\d[\d,.]*/g)]
      .map((match) => numberFrom(match[0]))
      .filter((number): number is number => number != null)
    const grade = gradeMatch ? numberFrom(gradeMatch[1]) : null
    const priceCandidates = numbers.filter((number) => number > 1000 && number !== grade)
    const price = priceCandidates.sort((a, b) => b - a)[0]
    if (!price) continue

    const hasGrade = Boolean(gradeMatch)
    const hasPriceUnit = /تومان|ریال|دلار|تن|قیمت/.test(line)
    const confidence = Math.min(0.96, 0.52 + (hasGrade ? 0.18 : 0) + (hasPriceUnit ? 0.16 : 0))
    rows.push({
      material,
      product_type: productTypeFor(line),
      grade,
      grade_unit: gradeMatch?.[2] || null,
      price,
      price_unit: /دلار|USD/i.test(line) ? "دلار / تن" : "تومان / تن",
      raw_row: originalLine.trim(),
      confidence,
    })
  }
  return rows
}

async function requireAdmin(request: Request, serviceClient: ReturnType<typeof createClient>) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "")
  if (!token) throw new Error("ورود مدیر لازم است")
  const { data, error } = await serviceClient.auth.getUser(token)
  if (error || !data.user) throw new Error("نشست مدیر معتبر نیست")
  const { data: admin, error: adminError } = await serviceClient
    .from("admin_users")
    .select("auth_user_id")
    .eq("auth_user_id", data.user.id)
    .maybeSingle()
  if (adminError || !admin) throw new Error("کاربر مجوز بازبینی قیمت ندارد")
  return data.user
}

async function runOcr(imageUrl: string) {
  const apiKey = Deno.env.get("OCR_SPACE_API_KEY")
  if (!apiKey) throw new Error("کلید OCR تنظیم نشده است؛ OCR_SPACE_API_KEY را در Secrets ثبت کنید")
  const body = new URLSearchParams({
    apikey: apiKey,
    url: imageUrl,
    language: "ara",
    isOverlayRequired: "false",
    isTable: "true",
    OCREngine: "2",
    scale: "true",
  })
  const response = await fetch(OCR_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(45_000),
  })
  if (!response.ok) throw new Error(`سرویس OCR با HTTP ${response.status} پاسخ داد`)
  const result = await response.json()
  if (result.IsErroredOnProcessing) throw new Error(result.ErrorMessage?.join("؛ ") || "پردازش OCR ناموفق بود")
  const rawText = (result.ParsedResults || []).map((item: { ParsedText?: string }) => item.ParsedText || "").join("\n").trim()
  if (!rawText) throw new Error("متنی از تصویر استخراج نشد")
  return rawText
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers })
  if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405)

  const serviceClient = createClient(
    Deno.env.get("SUPABASE_URL") || "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
  )
  let runId: string | null = null
  try {
    const user = await requireAdmin(request, serviceClient)
    const input = await request.json()
    const imageUrl = typeof input.image_url === "string" ? input.image_url.trim() : ""
    if (!/^https?:\/\//i.test(imageUrl)) throw new Error("image_url باید یک آدرس عمومی https باشد")

    const { data: run, error: runError } = await serviceClient.from("ore_market_ocr_runs").insert({
      source_name: input.source_name || "مس مارکت",
      source_url: input.source_url || DEFAULT_SOURCE_URL,
      source_post_id: input.source_post_id || null,
      image_url: imageUrl,
      published_at: input.published_at || null,
      created_by: user.id,
      status: "pending_review",
    }).select("id").single()
    if (runError || !run) throw new Error(runError?.message || "ثبت اجرای OCR ناموفق بود")
    runId = run.id

    const rawText = await runOcr(imageUrl)
    const rows = parseRows(rawText)
    if (!rows.length) throw new Error("از متن OCR ردیف معتبر قیمت استخراج نشد")
    const confidence = rows.reduce((sum, row) => sum + Number(row.confidence || 0), 0) / rows.length

    const { error: updateError } = await serviceClient.from("ore_market_ocr_runs").update({ raw_text: rawText, confidence }).eq("id", run.id)
    if (updateError) throw new Error(updateError.message)
    const { error: quoteError } = await serviceClient.from("ore_market_ocr_quotes").insert(rows.map((row) => ({ ...row, run_id: run.id })))
    if (quoteError) throw new Error(quoteError.message)

    return json({ ok: true, run_id: run.id, status: "pending_review", confidence, rows })
  } catch (error) {
    if (runId) await serviceClient.from("ore_market_ocr_runs").update({ status: "failed", error_message: error instanceof Error ? error.message : "خطای OCR" }).eq("id", runId)
    const message = error instanceof Error ? error.message : "خطای OCR"
    return json({ ok: false, run_id: runId, error: message }, message.includes("ورود") || message.includes("نشست") || message.includes("مجوز") ? 401 : 422)
  }
})
