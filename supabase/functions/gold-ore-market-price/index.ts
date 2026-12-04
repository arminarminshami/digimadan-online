import "jsr:@supabase/functions-js/edge-runtime.d.ts"

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json; charset=utf-8",
}

function parseGrade(value: string) {
  const normalized = value.replace(/,/g, ".")
  const number = Number(normalized)
  return Number.isFinite(number) ? number : null
}

function parsePrice(value: string) {
  const number = Number(value.replace(/,/g, ""))
  return Number.isFinite(number) ? number : null
}

async function loadMarketTable() {
  const response = await fetch("https://metaline.trade/exclusive-pricing/gold/", {
    headers: { "User-Agent": "DigiMadan-gold-ore-market/1.0" },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`منبع قیمت HTTP ${response.status}`)
  const html = await response.text()
  const start = html.indexOf("کلوخه اکسیدی کانسنگ طلا")
  const end = html.indexOf("کلوخه سولفیدی کانسنگ طلا", start)
  if (start < 0 || end <= start) throw new Error("جدول کلوخه اکسیدی در منبع پیدا نشد")
  const section = html.slice(start, end)
  const pattern = /کلوخه اکسیدی کانسنگ طلا با عیار\s*([0-9]+(?:[/.,][0-9]+)?)\s*گرم برتن[\s\S]{0,2500}?elementor-heading-title[^>]*>\s*([0-9,]+)\s*<\/h2>/gi
  const rows: Array<{ grade: number; pricePerTon: number }> = []
  for (const match of section.matchAll(pattern)) {
    const grade = parseGrade(match[1].replace("/", "."))
    const pricePerTon = parsePrice(match[2])
    if (grade != null && pricePerTon != null && pricePerTon > 0) rows.push({ grade, pricePerTon })
  }
  const unique = [...new Map(rows.map((row) => [row.grade, row])).values()].sort((a, b) => a.grade - b.grade)
  if (unique.length < 3) throw new Error("تعداد قیمت‌های معتبر منبع کافی نیست")
  const dateMatch = section.match(/(?:شنبه|یکشنبه|دوشنبه|سه‌شنبه|چهارشنبه|پنجشنبه|جمعه)[^<]{0,80}140\d/i)
  return { rows: unique, observedAt: dateMatch?.[0]?.trim() ?? null }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers })
  if (request.method !== "GET" && request.method !== "POST") return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), { status: 405, headers })
  try {
    const data = await loadMarketTable()
    return new Response(JSON.stringify({ ok: true, source: "Metaline", source_url: "https://metaline.trade/exclusive-pricing/gold/", product: "کلوخه اکسیدی کانسنگ طلا", unit: "تومان / تن", observed_at: data.observedAt, fetched_at: new Date().toISOString(), rows: data.rows }), { headers })
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "خطای دریافت جدول قیمت" }), { status: 502, headers })
  }
})
