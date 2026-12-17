const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

const SELECT = 'id,title,images,category,province,base_price,status,ad_type'

export async function getPublishedAdsPage({ from = 0, to = 17 } = {}) {
  const params = new URLSearchParams({
    select: SELECT,
    status: 'in.(published,live)',
    is_archived: 'eq.false',
    order: 'ranked_at.desc',
  })
  const response = await fetch(`${SUPABASE_URL}/rest/v1/ads?${params.toString()}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Range: `${from}-${to}`,
      Prefer: 'count=estimated',
    },
  })
  if (!response.ok) throw new Error(`Ads request failed (${response.status})`)

  const contentRange = response.headers.get('content-range') || ''
  const totalPart = contentRange.split('/')[1]
  const total = totalPart && totalPart !== '*' ? Number(totalPart) : 0
  return { data: await response.json(), total: Number.isFinite(total) ? total : 0 }
}
