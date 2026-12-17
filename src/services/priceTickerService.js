const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const CACHE_MS = 4 * 60 * 1000
let cachedPrices = null
let cachedAt = 0
let pendingRequest = null

export async function getTickerPrices() {
  if (cachedPrices && Date.now() - cachedAt < CACHE_MS) return cachedPrices
  if (pendingRequest) return pendingRequest

  const params = new URLSearchParams({
    select: 'id,key,label_fa,unit,sort_order,price_values(current_value,previous_value,change_percent,updated_at)',
    is_active: 'eq.true',
    order: 'sort_order.asc',
  })
  pendingRequest = fetch(`${SUPABASE_URL}/rest/v1/price_items?${params.toString()}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  })
    .then((response) => {
      if (!response.ok) throw new Error(`Price request failed (${response.status})`)
      return response.json()
    })
    .then((prices) => {
      cachedPrices = prices
      cachedAt = Date.now()
      return prices
    })
    .finally(() => {
      pendingRequest = null
    })

  return pendingRequest
}
