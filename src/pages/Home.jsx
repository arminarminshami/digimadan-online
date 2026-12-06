import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAllPrices, getGoldOreMarketPrices } from '../services/priceService'
import { getActiveBanners } from '../services/bannerService'
import LatestAdsPager from '../components/LatestAdsPager'
import DepthSection from '../components/DepthSection'
import GlobalSearchBar from '../components/GlobalSearchBar'
import PriceTicker from '../components/PriceTicker'
import { EmptyBlock } from '../components/StatusBlocks'
import { AD_CATEGORIES } from '../lib/constants'
import { useSeo, SITE_URL, SITE_NAME } from '../lib/useSeo'
import { ORE_MARKET_TABLES } from '../components/OreMarketTables'
import './Home.css'
import './HomeCompact.css'

const CATEGORY_ICONS = {
  mineral_materials: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M6 3h12l3 6-9 12L3 9l3-6Z" />
      <path d="M3 9h18M9 3l3 6 3-6M12 9v12" />
    </svg>
  ),
  mines: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M3 20L9 8l4 7 3-6 5 11H3Z" />
    </svg>
  ),
  partnership_investment: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="8" cy="9" r="3" />
      <circle cx="17" cy="9" r="3" />
      <path d="M2 20c0-3 2.7-5 6-5s6 2 6 5M11 20c0-2.4 2-4.4 4.5-4.4S20 17.6 20 20" />
    </svg>
  ),
  exploration_operations: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  ),
  extraction_operations: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M14.7 6.3a4 4 0 0 1-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 1 5.4-5.4L21 6l-3-3-3.3 3.3Z" />
    </svg>
  ),
}

function formatPriceValue(item) {
  const v = item.price_values?.[0] || item.price_values
  if (!v || v.current_value == null) return '—'
  return Number(v.current_value).toLocaleString('fa-IR') + (item.unit ? ` ${item.unit}` : '')
}

function priceChangePercent(item) {
  const v = item.price_values?.[0] || item.price_values
  return v?.change_percent ?? null
}

const compactPrice = (value) => Number(value).toLocaleString('fa-IR', { maximumFractionDigits: 0 })

export default function Home() {
  const [prices, setPrices] = useState([])
  const [oreMarket, setOreMarket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [, setError] = useState(false)
  const [banners, setBanners] = useState([])
  const [bannerIndex, setBannerIndex] = useState(0)

  useEffect(() => {
    getActiveBanners()
      .then(setBanners)
      .catch(() => setBanners([]))
  }, [])

  // چرخش خودکار بنرها هر ۶ ثانیه، فقط وقتی بیش از یک بنر فعال داریم
  useEffect(() => {
    if (banners.length < 2) return
    const timer = setInterval(() => {
      setBannerIndex((i) => (i + 1) % banners.length)
    }, 6000)
    return () => clearInterval(timer)
  }, [banners])

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const pricesData = await getAllPrices().catch(() => [])
        if (!mounted) return
        setPrices(pricesData)
      } catch (err) {
        if (mounted) setError(true)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    let mounted = true
    const loadOreMarket = () => getGoldOreMarketPrices().then((data) => mounted && setOreMarket(data)).catch(() => mounted && setOreMarket(null))
    loadOreMarket()
    const timer = setInterval(loadOreMarket, 30 * 60e3)
    return () => { mounted = false; clearInterval(timer) }
  }, [])

  // صفحه‌ی اصلی: معرفی سازمان به گوگل تا سایت به‌عنوان یک کسب‌وکار شناخته شود
  useSeo({
    description:
      'دیجی‌معدن، بازار آنلاین آگهی‌های معدنی ایران: خرید و فروش مواد معدنی، معادن، ماشین‌آلات معدنی و قیمت لحظه‌ای فلزات.',
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: 'fa-IR',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
      },
    },
  })

  return (
    <>
      {/* Hero banner — یک تصویر افقی بزرگ با متن روی آن؛ اگر چند بنر فعال باشد، خودکار می‌چرخد */}
      <section className="hero-banner">
        {banners.length > 0 ? (
          banners.map((b, i) => (
            <img
              key={b.id}
              src={b.image_url}
              alt="دیجی‌معدن"
              loading={i === bannerIndex ? 'eager' : 'lazy'}
              decoding="async"
              className={'hero-banner__img' + (i === bannerIndex ? ' hero-banner__img--active' : '')}
            />
          ))
        ) : (
          <img src="/banner.jpg" alt="دیجی‌معدن" className="hero-banner__img hero-banner__img--active" />
        )}
        <div className="hero-banner__overlay" />
        <div className="container hero-banner__content">
          <h1 className="sr-only">
            دیجی‌معدن — بازار آگهی‌های معدن ایران: خرید، فروش و مشارکت در صنعت معدن
          </h1>
          <div className="hero-banner__actions">
            <Link to="/ads" className="btn btn-primary">
              مشاهده آگهی‌ها
            </Link>
            <Link to="/submit-ad" className="btn btn-outline">
              ثبت آگهی
            </Link>
          </div>
        </div>
        {banners.length > 1 && (
          <div className="hero-banner__dots">
            {banners.map((b, i) => (
              <button
                key={b.id}
                className={'hero-banner__dot' + (i === bannerIndex ? ' hero-banner__dot--active' : '')}
                onClick={() => setBannerIndex(i)}
                aria-label={`نمایش بنر ${i + 1}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* Global site search */}
      <div className="container home-search-row">
        <GlobalSearchBar />
      </div>

      {/* Categories */}
      <DepthSection className="section section--tight" depth={0.7}>
        <div className="container">
          <div className="cat-row">
            {AD_CATEGORIES.map((cat) => (
              <Link key={cat.value} to={`/minerals?category=${cat.value}`} className="cat-chip">
                <span className="cat-chip__icon">{CATEGORY_ICONS[cat.value]}</span>
                <span className="cat-chip__label">{cat.label}</span>
              </Link>
            ))}
            <Link to="/lab-equipment" className="cat-chip">
              <span className="cat-chip__icon">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 001.3 2.2h12.4a1.5 1.5 0 001.3-2.2L14 9V3M7.5 15h9" />
                </svg>
              </span>
              <span className="cat-chip__label">تجهیزات آزمایشگاهی</span>
            </Link>
          </div>
        </div>
      </DepthSection>

      <div className="strata-seam" />

      <section className="home-bourse-board" aria-label="مرجع قیمت بازار معدن ایران">
        <div className="container">
          <div className="home-bourse-board__head">
            <div><span className="home-bourse-board__live">● زنده</span><h2>مرجع قیمت بازار معدن ایران</h2><p>دلار، طلا، سکه و فلزات معدنی در یک تابلوی کامل بورس</p></div>
            <Link to="/prices" className="section-link">جزئیات ←</Link>
          </div>
          <PriceTicker variant="board" />
        </div>
      </section>

      {/* ویجت فشرده قیمت فلزات اصلی و خاک/کلوخه */}
      <DepthSection className="section home-prices-compact" depth={0.9}>
        <div className="container">
          <div className="home-prices-compact__head"><h2 className="home-prices-compact__title"><span className="home-prices-compact__dot" />قیمت‌های اصلی و خاک/کلوخه</h2><Link to="/prices" className="section-link">مشاهده همه ←</Link></div>
          <div className="home-price-table-wrap"><table className="home-price-table" aria-label="قیمت کامل فلزات و خاک و کلوخه"><thead><tr><th>گروه</th><th>ماده معدنی</th><th>قیمت کامل</th><th>وضعیت</th></tr></thead><tbody>
            {!loading && prices.map((item) => {
              const value = item.price_values?.[0] || item.price_values
              const price = Number(value?.current_value)
              if (!price) return null
              const change = priceChangePercent(item)
              return <tr key={item.key}><td>فلز اصلی</td><td><Link to="/prices">{item.label_fa}</Link></td><td className="home-price-table__number">{formatPriceValue(item)}{change != null && <small className={change >= 0 ? 'is-up' : 'is-down'}> {change >= 0 ? '▲' : '▼'} {Math.abs(change).toLocaleString('fa-IR', { maximumFractionDigits: 1 })}٪</small>}</td><td>زنده</td></tr>
            })}
            {ORE_MARKET_TABLES.map((table) => {
              const rows = table.key === 'gold' ? oreMarket?.rows?.map((row) => Number(row.pricePerTon)) : table.rows?.filter((row) => typeof row[1] === 'number').map((row) => row[1])
              const validRows = rows?.filter((value) => Number.isFinite(value)) || []
              const value = validRows.length ? validRows.length === 1 ? `${compactPrice(validRows[0])} تومان / تن` : `از ${compactPrice(Math.min(...validRows))} تا ${compactPrice(Math.max(...validRows))} تومان / تن` : 'داده معتبر موجود نیست'
              return <tr key={`ore-${table.key}`}><td>خاک / کلوخه</td><td><Link to="/prices#ore-market-prices">{table.title} — {table.material}</Link></td><td className="home-price-table__number">{value}</td><td>{table.status}</td></tr>
            })}
          </tbody></table></div>
          <p className="home-prices-compact__note">قیمت‌های خاک و کلوخه، مرجع یا آگهی منتشرشده‌اند و قیمت قطعی معامله نیستند.</p>
        </div>
      </DepthSection>

      <div className="strata-seam" />

      {/* Latest tender ads */}
      <DepthSection className="section section--alt" depth={1}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">تازه‌ترین</span>
              <h2 className="section-title">آگهی‌های تازه</h2>
            </div>
            <Link to="/ads" className="section-link">
              مشاهده همه ←
            </Link>
          </div>

          <LatestAdsPager />
        </div>
      </DepthSection>

      <div className="strata-seam" />

      {/* Contact section */}
      <DepthSection className="section section--alt" depth={1.2}>
        <div className="container contact-cta">
          <div>
            <h2 className="section-title">آگهی شما را در دیجی‌معدن منتشر می‌کنیم</h2>
            <p className="contact-cta__desc">
              برای ثبت آگهی معدن، ماده معدنی، درخواست مشارکت یا معرفی
              خدمات معدن‌کاری خود، همین حالا آگهی خود را ثبت کنید.
            </p>
          </div>
          <Link to="/submit-ad" className="btn btn-dark">
            ثبت آگهی
          </Link>
        </div>
      </DepthSection>
    </>
  )
}
