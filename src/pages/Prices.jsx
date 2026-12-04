import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { getAllPrices, getPriceHistory, getGoldOreMarketPrices } from '../services/priceService'
import { useSeo } from '../lib/useSeo'
import OreMarketTables from '../components/OreMarketTables'
import { LoadingBlock } from '../components/StatusBlocks'
import './Prices.css'

const DISPLAY_KEYS = ['ir_gold_24k', 'cu', 'xagusd', 'pb', 'zn', 'mn']
const GOLD_KEY = 'ir_gold_24k'
const fmt = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d })
const getValue = (item) => item?.price_values?.[0] || item?.price_values || null

function PriceCard({ item, isGold }) {
  const value = getValue(item)
  const price = Number(value?.current_value) || 0
  const change = value?.change_percent == null ? null : Number(value.change_percent)
  const updated = value?.updated_at ? new Date(value.updated_at) : null
  const stale = !updated || (Date.now() - updated.getTime()) > 6 * 60 * 60 * 1000
  const trend = change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat'
  return (
    <article className={`metal-card ${isGold ? 'metal-card--gold' : ''}`}>
      <div className="metal-card__top"><h2>{item.label_fa}</h2><span>{item.unit}</span></div>
      {price > 0 ? <>
        <strong className="metal-card__value">{fmt(price, 2)}</strong>
        {change != null && <span className={`metal-card__change metal-card__change--${trend}`}>{trend === 'up' ? '▲' : trend === 'down' ? '▼' : '■'} {fmt(Math.abs(change), 2)}٪</span>}
        <div className="metal-card__meta">{updated && <>به‌روزرسانی: {updated.toLocaleDateString('fa-IR')}، {updated.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</>}{stale && <b>اطلاعات ممکن است قدیمی باشد</b>}</div>
      </> : <p className="metal-card__empty">فعلاً قیمت در دسترس نیست.</p>}
    </article>
  )
}

export default function Prices() {
  const location = useLocation()
  const [items, setItems] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [oreMarket, setOreMarket] = useState(null)

  useSeo({
    title: 'قیمت فلزات و خاک طلا در ایران',
    description: 'قیمت لحظه‌ای طلا، مس، نقره، سرب، روی و منگنز؛ جدول قیمت مرجع خاک و کلوخه طلا، مس، روی و منگنز با عیار، واحد، تاریخ و منبع.',
    keywords: 'قیمت خاک طلا، قیمت کلوخه طلا، قیمت خاک مس، قیمت کلوخه مس، قیمت خاک روی، قیمت منگنز، قیمت فلزات ایران',
    path: '/prices',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: 'قیمت فلزات و خاک و کلوخه معدنی در ایران',
      description: 'جدول قیمت فلزات و قیمت مرجع خاک و کلوخه مواد معدنی در بازار ایران.',
      url: 'https://digimadan.com/prices',
      inLanguage: 'fa-IR',
      isAccessibleForFree: true,
      creator: { '@type': 'Organization', name: 'دیجی‌معدن', url: 'https://digimadan.com' },
      variableMeasured: ['قیمت طلا', 'قیمت مس', 'قیمت نقره', 'قیمت سرب', 'قیمت روی', 'قیمت منگنز', 'قیمت خاک طلا'],
      dateModified: oreMarket?.fetched_at || undefined,
    },
  })

  useEffect(() => {
    let alive = true
    const load = () => getAllPrices().then((rows) => {
      if (!alive) return
      const selected = DISPLAY_KEYS.map((key) => rows.find((item) => item.key === key)).filter(Boolean)
      setItems(selected)
      const gold = selected.find((item) => item.key === GOLD_KEY)
      if (gold) getPriceHistory(gold.id, { days: 30 }).then((rows) => {
        if (!alive) return
        const byDay = new Map()
        rows.forEach((row) => { if (Number(row.value) > 0) byDay.set(new Date(row.recorded_at).toLocaleDateString('fa-IR'), Number(row.value)) })
        setHistory([...byDay].map(([date, value]) => ({ date, value })))
      }).catch(() => {})
    }).catch(() => {}).finally(() => alive && setLoading(false))
    load()
    const timer = setInterval(load, 5 * 60e3)
    return () => { alive = false; clearInterval(timer) }
  }, [])

  useEffect(() => {
    let alive = true
    const loadMarket = () => getGoldOreMarketPrices().then((data) => alive && setOreMarket(data)).catch(() => alive && setOreMarket(null))
    loadMarket()
    const timer = setInterval(loadMarket, 30 * 60e3)
    return () => { alive = false; clearInterval(timer) }
  }, [])

  useEffect(() => { if (!loading && location.hash === '#ore-market-prices') document.getElementById('ore-market-prices')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [loading, location.hash])

  const gold = items.find((item) => item.key === GOLD_KEY)
  const chartDomain = useMemo(() => ['auto', 'auto'], [])
  if (loading) return <LoadingBlock label="در حال بارگذاری قیمت فلزات..." />

  return <div className="container prices-page">
    <h1 className="section-title">قیمت فلزات و خاک و کلوخه معدنی</h1>
    <p className="prices-page__subtitle">قیمت‌های بازار جهانی/بازاری با واحد واقعی هر فلز؛ داده‌ها تقریبی و راهنما هستند و قیمت قطعی خریدوفروش داخلی محسوب نمی‌شوند.</p>
    <section className="metal-grid" aria-label="قیمت فلزات">{items.map((item) => <PriceCard key={item.key} item={item} isGold={item.key === GOLD_KEY} />)}</section>
    <div id="ore-market-prices"><OreMarketTables goldRows={oreMarket?.rows || []} goldObservedAt={oreMarket?.observed_at} /></div>
    {history.length > 1 && <section className="gold-chart" aria-label="نمودار قیمت طلا"><h2>روند قیمت طلای ۲۴ عیار (۳۰ روز اخیر)</h2><div dir="ltr"><ResponsiveContainer width="100%" height={240}><LineChart data={history}><CartesianGrid strokeDasharray="3 3" stroke="#E2DCCB" /><XAxis dataKey="date" tick={{ fontSize: 11 }} /><YAxis domain={chartDomain} width={56} tickFormatter={(x) => fmt(x / 1e6, 1) + 'م'} /><Tooltip formatter={(x) => [fmt(x) + ' تومان', 'قیمت']} /><Line type="monotone" dataKey="value" stroke="#C2703D" strokeWidth={2.4} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div></section>}
    <p className="gold-source">منبع فلزات: TGJU. به‌روزرسانی خودکار هر ۵ دقیقه انجام می‌شود. واحدها یکسان نیستند: مس برحسب پوند، نقره برحسب انس و سرب، روی و منگنز برحسب متریک‌تن نمایش داده می‌شوند.</p>
  </div>
}
