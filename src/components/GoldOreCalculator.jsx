import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import './GoldOreCalculator.css'

const FA = '۰۱۲۳۴۵۶۷۸۹'
const AR = '٠١٢٣٤٥٦٧٨٩'

function parseNum(value) {
  if (value == null) return NaN
  let text = String(value)
    .replace(/[۰-۹]/g, (digit) => FA.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => AR.indexOf(digit))
    .replace(/[\s\u200c]/g, '')
    .replace(/[٫/]/g, '.')
  if (/[,،٬]/.test(text)) {
    if (/^\d{1,3}([,،٬]\d{3})+(\.\d+)?$/.test(text)) text = text.replace(/[,،٬]/g, '')
    else text = text.replace(/[,،٬]/, '.')
  }
  return text === '' ? NaN : Number(text)
}

const fmt = (number, digits = 0) => Number(number).toLocaleString('fa-IR', { maximumFractionDigits: digits })
const toWords = (number) => {
  if (!Number.isFinite(number)) return ''
  const value = Math.round(Math.abs(number) / 1000) * 1000
  if (value < 1000) return `${fmt(Math.round(Math.abs(number)))} تومان`
  const parts = []
  const billions = Math.floor(value / 1e9)
  const millions = Math.floor((value % 1e9) / 1e6)
  const thousands = Math.floor((value % 1e6) / 1e3)
  if (billions) parts.push(`${fmt(billions)} میلیارد`)
  if (millions) parts.push(`${fmt(millions)} میلیون`)
  if (thousands) parts.push(`${fmt(thousands)} هزار`)
  return `${parts.join(' و ')} تومان`
}

function getMarketPrice(grade, rows) {
  if (!Number.isFinite(grade) || grade <= 0 || !rows.length) return null
  const sorted = [...rows].sort((a, b) => Number(a.grade) - Number(b.grade))
  const exact = sorted.find((row) => Math.abs(Number(row.grade) - grade) < 0.000001)
  if (exact) return { price: Number(exact.pricePerTon), interpolated: false, from: exact, to: exact }
  const lower = [...sorted].reverse().find((row) => Number(row.grade) < grade)
  const upper = sorted.find((row) => Number(row.grade) > grade)
  if (!lower || !upper) return null
  const ratio = (grade - Number(lower.grade)) / (Number(upper.grade) - Number(lower.grade))
  const price = Number(lower.pricePerTon) + ratio * (Number(upper.pricePerTon) - Number(lower.pricePerTon))
  return { price, interpolated: true, from: lower, to: upper }
}

const DEFAULT_PRESETS = [0.5, 1, 2, 3, 4, 5, 6, 8, 10]

export default function GoldOreCalculator({ marketRows = [], marketObservedAt, marketFetchedAt }) {
  const [grade, setGrade] = useState('')
  const [tons, setTons] = useState('1')
  const gradeValue = parseNum(grade)
  const tonsValue = parseNum(tons)
  const market = useMemo(() => getMarketPrice(gradeValue, marketRows), [gradeValue, marketRows])
  const validTons = Number.isFinite(tonsValue) && tonsValue > 0
  const total = market && validTons ? market.price * tonsValue : null
  const hasMarketData = marketRows.length > 0
  const minGrade = hasMarketData ? Math.min(...marketRows.map((row) => Number(row.grade))) : null
  const maxGrade = hasMarketData ? Math.max(...marketRows.map((row) => Number(row.grade))) : null
  const outsideRange = Number.isFinite(gradeValue) && hasMarketData && (gradeValue < minGrade || gradeValue > maxGrade)

  return (
    <section className="gold-calc" id="calculator" aria-label="ماشین‌حساب قیمت مرجع کلوخه اکسیدی طلا">
      <header className="gold-calc__head">
        <h2>ماشین‌حساب قیمت کلوخه طلا</h2>
        <p>این محاسبه از جدول قیمت مرجع بازار ایران برای <b>کلوخه اکسیدی کانسنگ طلا</b> استفاده می‌کند؛ نه از قیمت طلای خام.</p>
      </header>

      <div className="gold-calc__fields">
        <label className="gold-calc__field gold-calc__field--main">
          <span>عیار طلا (گرم در تن)</span>
          <input type="text" inputMode="decimal" autoComplete="off" placeholder="مثلاً ۳٫۵" value={grade} onChange={(event) => setGrade(event.target.value)} />
          <div className="gold-calc__chips" role="group" aria-label="عیارهای موجود در جدول بازار">
            {(marketRows.length ? marketRows.map((row) => Number(row.grade)) : DEFAULT_PRESETS).map((value) => <button type="button" key={value} onClick={() => setGrade(String(value))}>{fmt(value, 1)} گرم/تن</button>)}
          </div>
        </label>
        <label className="gold-calc__field">
          <span>مقدار کلوخه (تن)</span>
          <input type="text" inputMode="decimal" autoComplete="off" value={tons} onChange={(event) => setTons(event.target.value)} />
        </label>
      </div>

      {!hasMarketData && <p className="gold-calc__warn">جدول قیمت مرجع فعلاً از منبع بازار دریافت نشده است؛ برای جلوگیری از نمایش عدد ساختگی، نتیجه محاسبه نمی‌شود.</p>}
      {outsideRange && <p className="gold-calc__warn">این عیار خارج از بازه جدول منبع است ({fmt(minGrade, 1)} تا {fmt(maxGrade, 1)} گرم در تن). برای قیمت واقعی، آنالیز و استعلام مستقیم لازم است.</p>}
      {hasMarketData && market && validTons ? (
        <div className="gold-calc__result" aria-live="polite">
          <div className="gold-calc__main">
            <small>قیمت مرجع بازار ایران برای هر تن کلوخه اکسیدی</small>
            <strong>{toWords(total)}</strong>
            <span>{fmt(Math.round(total))} تومان برای {fmt(tonsValue, 3)} تن</span>
            <span className="gold-calc__eq" dir="rtl">{fmt(market.price)} تومان/تن × {fmt(tonsValue, 3)} تن</span>
          </div>
          <dl className="gold-calc__rows">
            <div><dt>قیمت مرجع هر تن</dt><dd>{toWords(market.price)}</dd></div>
            {market.interpolated && <div className="gold-calc__raw"><dt>روش تعیین قیمت</dt><dd>برآورد بین دو عیار جدول</dd></div>}
            <div className="gold-calc__rec"><dt>نوع ماده</dt><dd>کلوخه اکسیدی کانسنگ طلا</dd></div>
          </dl>
          <Link to="/submit-ad" className="btn btn-primary gold-calc__cta">ثبت آگهی فروش کلوخه طلا</Link>
        </div>
      ) : <p className="gold-calc__hint">عیار و مقدار کلوخه را وارد کنید تا قیمت مرجع هر تن نمایش داده شود.</p>}

      <p className="gold-calc__note">
        این عدد <b>قیمت مرجع اعلامی بازار ایران</b> است و قیمت قطعی هر معامله نیست. قیمت نهایی خریدوفروش با توجه به اکسیدی یا سولفیدی بودن، نتیجه آنالیز، بازیابی، رطوبت، محل بارگیری، هزینه حمل، مقدار محموله و شرایط پرداخت تغییر می‌کند.
        {marketObservedAt ? ` تاریخ جدول منبع: ${marketObservedAt}.` : ''}{marketFetchedAt ? ` دریافت از منبع: ${new Date(marketFetchedAt).toLocaleString('fa-IR')}.` : ''}
      </p>
    </section>
  )
}
