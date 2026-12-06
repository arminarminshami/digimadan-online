import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json; charset=utf-8",
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? ""
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

const SOURCES = [
  { key: "usd", slug: "price_dollar_rl", label: "دلار آزاد", unit: "تومان", scale: 0.1 },
  { key: "ir_gold_18k", slug: "geram18", label: "طلای ۱۸ عیار", unit: "تومان / گرم", scale: 0.1 },
  { key: "ir_gold_24k", slug: "geram24", label: "طلای ۲۴ عیار", unit: "تومان / گرم", scale: 0.1 },
  { key: "ir_coin_emami", slug: "sekee", label: "سکه تمام", unit: "تومان", scale: 0.1 },
  { key: "ir_coin_half", slug: "nim", label: "نیم سکه", unit: "تومان", scale: 0.1 },
  { key: "ir_coin_quarter", slug: "rob", label: "ربع سکه", unit: "تومان", scale: 0.1 },
  { key: "cu", slug: "basemetal-copper", label: "مس", unit: "دلار / پوند", scale: 1 },
  { key: "xagusd", slug: "silver", label: "نقره", unit: "دلار / انس", scale: 1 },
  { key: "pb", slug: "basemetal-lead", label: "سرب", unit: "دلار / متریک‌تن", scale: 1 },
  { key: "zn", slug: "basemetal-zinc", label: "روی", unit: "دلار / متریک‌تن", scale: 1 },
  { key: "mn", slug: "basemetal-manganese", label: "منگنز", unit: "دلار / متریک‌تن", scale: 1 },
] as const

function parseNumber(value: string) {
  const normalized = value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٬،]/g, ",")
    .replace(/\s+/g, "")
    .replace(/,/g, "")
  const number = Number(normalized)
  return Number.isFinite(number) ? number : null
}

function extractLastTrade(html: string) {
  const match = html.match(/data-col=["']info\.last_trade\.PDrCotVal["'][^>]*>([\s\S]*?)<\//i)
  if (!match) return null
  return parseNumber(match[1].replace(/<[^>]+>/g, "").trim())
}

async function fetchSource(source: (typeof SOURCES)[number]) {
  const response = await fetch(`https://www.tgju.org/profile/${source.slug}`, {
    headers: { "User-Agent": "DigiMadan-price-sync/1.0" },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`TGJU HTTP ${response.status}`)
  const html = await response.text()
  const value = extractLastTrade(html)
  if (value == null || value <= 0) throw new Error("مقدار معتبر در پاسخ منبع پیدا نشد")
  return { ...source, value: value * source.scale }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })
  if (request.method !== "POST" && request.method !== "GET") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), { status: 405, headers: corsHeaders })
  }

  const startedAt = new Date().toISOString()
  const results: Array<Record<string, unknown>> = []
  const failures: Array<Record<string, string>> = []

  try {
    const fetched = await Promise.all(SOURCES.map(async (source) => {
      try { return await fetchSource(source) } catch (error) {
        failures.push({ key: source.key, label: source.label, error: error instanceof Error ? error.message : "خطای نامشخص" })
        return null
      }
    }))

    const valid = fetched.filter(Boolean) as Array<(typeof SOURCES)[number] & { value: number }>
    if (valid.length === 0) {
      return new Response(JSON.stringify({ ok: false, started_at: startedAt, error: "هیچ قیمت معتبری از TGJU دریافت نشد", failures }), { status: 502, headers: corsHeaders })
    }

    const { data: items, error: itemsError } = await supabase
      .from("price_items")
      .select("id,key")
      .in("key", SOURCES.map((source) => source.key))
    if (itemsError) throw itemsError

    const itemByKey = new Map((items ?? []).map((item) => [item.key, item.id]))
    for (const source of valid) {
      const priceItemId = itemByKey.get(source.key)
      if (!priceItemId) {
        failures.push({ key: source.key, label: source.label, error: "قلم قیمت در دیتابیس وجود ندارد" })
        continue
      }

      const { data: previous, error: previousError } = await supabase
        .from("price_values")
        .select("current_value")
        .eq("price_item_id", priceItemId)
        .maybeSingle()
      if (previousError) throw previousError

      const oldValue = Number(previous?.current_value)
      const changePercent = Number.isFinite(oldValue) && oldValue > 0
        ? ((source.value - oldValue) / oldValue) * 100
        : 0
      const updatedAt = new Date().toISOString()

      const { error: valueError } = await supabase.from("price_values").upsert({
        price_item_id: priceItemId,
        previous_value: Number.isFinite(oldValue) && oldValue > 0 ? oldValue : null,
        current_value: source.value,
        change_percent: Number(changePercent.toFixed(4)),
        day_low: source.value,
        day_high: source.value,
        updated_at: updatedAt,
      }, { onConflict: "price_item_id" })
      if (valueError) throw valueError

      if (!Number.isFinite(oldValue) || oldValue !== source.value) {
        const { error: historyError } = await supabase.from("price_history").insert({ price_item_id: priceItemId, value: source.value, recorded_at: updatedAt })
        if (historyError) throw historyError
      }
      results.push({ key: source.key, label: source.label, unit: source.unit, value: source.value, change_percent: Number(changePercent.toFixed(2)), updated_at: updatedAt })
    }

    return new Response(JSON.stringify({ ok: failures.length === 0, source: "TGJU", started_at: startedAt, updated: results, failures }), { status: failures.length === SOURCES.length ? 502 : 200, headers: corsHeaders })
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, source: "TGJU", error: error instanceof Error ? error.message : "خطای داخلی همگام‌سازی" }), { status: 500, headers: corsHeaders })
  }
})
