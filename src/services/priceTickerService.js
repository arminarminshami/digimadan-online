const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export async function getTickerPrices({ signal } = {}) {
  const params = new URLSearchParams({
    select: 'id,key,label_fa,unit,sort_order,price_values(current_value,previous_value,change_percent,updated_at)',
    is_active: 'eq.true',
    order: 'sort_order.asc',
  })
  const response = await fetch(`${SUPABASE_URL}/rest/v1/price_items?${params.toString()}`, {
    signal,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  })
  if (!response.ok) throw new Error(`Price request failed (${response.status})`)
  return response.json()
}
