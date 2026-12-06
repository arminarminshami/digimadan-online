import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { getAllPrices, getPriceHistory, getGoldOreMarketPrices } from '../services/priceService'
import { useSeo } from '../lib/useSeo'
import OreMarketTables from '../components/OreMarketTables'
import { LoadingBlock } from '../components/StatusBlocks'
import './Prices.css'

const DISPLAY_KEYS = ['usd', 'ir_gold_18k', 'ir_gold_24k', 'ir_coin_emami', 'ir_coin_half', 'ir_coin_quarter', 'cu', 'xagusd', 'pb', 'zn', 'mn']
const GOLD_KEY = 'ir_gold_24k'
const fmt = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d })
const getValue = (item) => item?.price_values?.[0] || item?.price_values || null

function MarketBoard({ items }) {
  return <section className="market-board" aria-label="تابلو قیمت آنلاین مواد معدنی">
    <div className="market-board__title"><span className="market-board__live">● زنده</span><strong>تابلو قیمت آنلاین مواد معدنی</strong><small>به‌روزرسانی خودکار هر ۵ دقیقه</small></div>
    <div className="market-board__scroll"><table className="market-board__table"><thead><tr><th>نام کالا</th><th>قیمت آنلاین</th><th>میزان تغییر</th><th>واحد</th></tr></thead><tbody>
      {items.map((item) => {
        const value = getValue(item)
        const price = Number(value?.current_value) || 0
        const change = value?.change_percent == null ? null : Number(value.change_percent)
        const trend = change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat'
        return <tr key={item.key}><td className="market-board__name">{item.label_fa}</td><td className="market-board__price">{price > 0 ? fmt(price, 2) : '—'}</td><td className={`market-board__change market-board__change--${trend}`}>{change == null ? '—' : `${trend === 'up' ? '▲' : trend === 'down' ? '▼' : '■'} ${fmt(Math.abs(change), 2)}٪`}</td><td className="market-board__unit">{item.unit || '—'}</td></tr>
      })}
    </tbody></table></div>
  </section>
}

export default function Prices() {
  const location = useLocation()
  const [items, setItems] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [oreMarket, setOreMarket] = useState(null)

  useSeo({
    title: 'قیمت مواد معدنی و خاک مواد معدنی در ایران',
    description: 'تابلو قیمت آنلاین دلار، طلای ۱۸ و ۲۴ عیار، سکه تمام، نیم و ربع، مس، نقره، سرب، روی و منگنز؛ به‌همراه قیمت مرجع خاک و کلوخه مواد معدنی.',
    keywords: 'قیمت دلار، قیمت طلای ۱۸ عیار، قیمت طلای ۲۴ عیار، قیمت سکه تمام، قیمت نیم سکه، قیمت ربع سکه، قیمت خاک مواد معدنی',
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
      variableMeasured: ['قیمت دلار', 'قیمت طلای ۱۸ عیار', 'قیمت طلای ۲۴ عیار', 'قیمت سکه تمام', 'قیمت نیم سکه', 'قیمت ربع سکه', 'قیمت خاک مواد معدنی'],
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

  const chartDomain = useMemo(() => ['auto', 'auto'], [])
  if (loading) return <LoadingBlock label="در حال بارگذاری قیمت فلزات..." />

  return <div className="container prices-page">
    <h1 className="section-title">تابلو قیمت دلار، طلا و سکه</h1>
    <p className="prices-page__subtitle">قیمت دلار آزاد در بالای تابلو و پس از آن طلای ۱۸ و ۲۴ عیار، سکه تمام، نیم و ربع نمایش داده می‌شود. این ارقام تقریبی و راهنما هستند و قیمت قطعی خریدوفروش داخلی محسوب نمی‌شوند.</p>
    <MarketBoard items={items} />
    <div id="ore-market-prices"><OreMarketTables goldRows={oreMarket?.rows || []} goldObservedAt={oreMarket?.observed_at} /></div>
    {history.length > 1 && <section className="gold-chart" aria-label="نمودار قیمت طلا"><h2>روند قیمت طلای ۲۴ عیار (۳۰ روز اخیر)</h2><div dir="ltr"><ResponsiveContainer width="100%" height={240}><LineChart data={history}><CartesianGrid strokeDasharray="3 3" stroke="#34443b" /><XAxis dataKey="date" tick={{ fontSize: 11 }} /><YAxis domain={chartDomain} width={56} tickFormatter={(x) => fmt(x / 1e6, 1) + 'م'} /><Tooltip formatter={(x) => [fmt(x) + ' تومان', 'قیمت']} /><Line type="monotone" dataKey="value" stroke="#b7e984" strokeWidth={2.4} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div></section>}
    <p className="gold-source">منبع فلزات: TGJU. به‌روزرسانی خودکار هر ۵ دقیقه انجام می‌شود. واحد هر فلز در ستون واحد مشخص شده است.</p>
  </div>
}
