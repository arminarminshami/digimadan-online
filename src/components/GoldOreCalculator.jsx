import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './GoldOreCalculator.css'

const FA = '۰۱۲۳۴۵۶۷۸۹'
const AR = '٠١٢٣٤٥٦٧٨٩'

// ورودی‌های فارسی/عربی را به عدد تبدیل می‌کند؛ «۳٫۵»، «3,5» و «۳,۵» همگی 3.5 هستند.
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

function toWords(number) {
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

const PRESETS = [1, 2, 5, 10]

// فرمول استاندارد ارزش تئوریک: عیار (گرم در تن) × تناژ (تن) × قیمت هر گرم طلای ۲۴ عیار.
// مبلغ قابل‌استخراج = ارزش تئوریک × درصد بازیابی ÷ ۱۰۰.
export default function GoldOreCalculator({ pricePerGram, updatedAt }) {
  const [grade, setGrade] = useState('')
  const [tons, setTons] = useState('1')
  const [recovery, setRecovery] = useState('85')
  const [price, setPrice] = useState('')
  const priceTouched = useRef(false)

  useEffect(() => {
    if (!priceTouched.current && Number(pricePerGram) > 0) setPrice(String(Math.round(pricePerGram)))
  }, [pricePerGram])

  const result = useMemo(() => {
    const gradeValue = parseNum(grade)
    const tonsValue = parseNum(tons)
    const recoveryValue = parseNum(recovery)
    const priceValue = parseNum(price)
    const validBase = gradeValue > 0 && tonsValue > 0 && priceValue > 0
    const validRecovery = recoveryValue >= 0 && recoveryValue <= 100
    if (!validBase) return { ok: false, gradeValue, tonsValue, recoveryValue, priceValue }

    const goldGrams = gradeValue * tonsValue
    const theoreticalValue = goldGrams * priceValue
    const recoverableValue = validRecovery ? theoreticalValue * recoveryValue / 100 : null
    return {
      ok: true,
      gradeValue,
      tonsValue,
      recoveryValue: validRecovery ? recoveryValue : null,
      priceValue,
      goldGrams,
      theoreticalValue,
      recoverableValue,
    }
  }, [grade, tons, recovery, price])

  const warnHigh = result.gradeValue > 1000
  const usingLive = Number(pricePerGram) > 0 && Math.round(parseNum(price)) === Math.round(Number(pricePerGram))
  const displayValue = result.recoverableValue ?? result.theoreticalValue

  return (
    <section className="gold-calc" id="calculator" aria-label="ماشین‌حساب ارزش کلوخه و خاک طلا">
      <header className="gold-calc__head">
        <h2>ماشین‌حساب قیمت کلوخه و خاک طلا</h2>
        <p>عیار را به گرم در تن وارد کنید. نتیجه بر اساس قیمت هر گرم طلای ۲۴ عیار محاسبه می‌شود.</p>
      </header>

      <div className="gold-calc__fields">
        <label className="gold-calc__field gold-calc__field--main">
          <span>عیار طلا (گرم در تن)</span>
          <input type="text" inputMode="decimal" autoComplete="off" placeholder="مثلاً ۳٫۵" value={grade} onChange={(event) => setGrade(event.target.value)} />
          <div className="gold-calc__chips" role="group" aria-label="عیارهای پیشنهادی">
            {PRESETS.map((value) => <button type="button" key={value} onClick={() => setGrade(String(value))}>{fmt(value)} گرم در تن</button>)}
          </div>
        </label>

        <label className="gold-calc__field">
          <span>مقدار کلوخه/خاک (تن)</span>
          <input type="text" inputMode="decimal" autoComplete="off" value={tons} onChange={(event) => setTons(event.target.value)} />
        </label>

        <label className="gold-calc__field">
          <span>درصد بازیابی (٪)</span>
          <input type="text" inputMode="decimal" autoComplete="off" value={recovery} onChange={(event) => setRecovery(event.target.value)} />
        </label>

        <label className="gold-calc__field gold-calc__field--wide">
          <span>قیمت هر گرم طلای ۲۴ عیار (تومان) {usingLive && <em className="gold-calc__live">قیمت زنده</em>}</span>
          <input type="text" inputMode="numeric" autoComplete="off" value={price} onChange={(event) => { priceTouched.current = true; setPrice(event.target.value) }} />
          {pricePerGram > 0 && !usingLive && <button type="button" className="gold-calc__reset" onClick={() => { priceTouched.current = false; setPrice(String(Math.round(pricePerGram))) }}>برگرداندن به قیمت زنده ({fmt(pricePerGram)} تومان)</button>}
        </label>
      </div>

      {warnHigh && <p className="gold-calc__warn">عیار وارد شده بسیار بالاست. مطمئن شوید مقدار برحسب «گرم در تن» وارد شده است، نه درصد یا گرم در کیلوگرم.</p>}
      {result.recoveryValue == null && result.ok && <p className="gold-calc__warn">درصد بازیابی باید عددی بین صفر تا ۱۰۰ باشد؛ فعلاً فقط ارزش تئوریک نمایش داده می‌شود.</p>}

      {result.ok ? (
        <div className="gold-calc__result" aria-live="polite">
          <div className="gold-calc__main">
            <small>{result.recoverableValue != null ? `ارزش تقریبی قابل‌استخراج با بازیابی ${fmt(result.recoveryValue, 1)}٪` : 'ارزش تئوریک قبل از بازیابی'}</small>
            <strong>{toWords(displayValue)}</strong>
            <span>{fmt(Math.round(displayValue))} تومان</span>
            <span className="gold-calc__eq" dir="rtl">{fmt(result.gradeValue, 3)} گرم در تن × {fmt(result.tonsValue, 3)} تن × {fmt(result.priceValue)} تومان</span>
          </div>

          <dl className="gold-calc__rows">
            <div>
              <dt>طلای موجود طبق عیار</dt>
              <dd>{fmt(result.goldGrams, 2)} گرم{result.goldGrams >= 1000 ? ` (${fmt(result.goldGrams / 1000, 2)} کیلوگرم)` : ''}</dd>
            </div>
            <div className="gold-calc__raw">
              <dt>ارزش تئوریک قبل از بازیابی</dt>
              <dd>{toWords(result.theoreticalValue)}</dd>
            </div>
            {result.recoverableValue != null && <div className="gold-calc__rec"><dt>ارزش قابل‌استخراج پس از بازیابی</dt><dd>{toWords(result.recoverableValue)}</dd></div>}
          </dl>

          <Link to="/submit-ad" className="btn btn-primary gold-calc__cta">ثبت رایگان آگهی فروش کلوخه/خاک</Link>
        </div>
      ) : <p className="gold-calc__hint">عیار طلا را وارد کنید تا نتیجه نمایش داده شود.</p>}

      <p className="gold-calc__note">
        فرمول: <b>عیار (گرم در تن) × مقدار (تن) × قیمت هر گرم طلای ۲۴ عیار</b> = ارزش تئوریک. سپس ارزش تئوریک × بازیابی ÷ ۱۰۰ = ارزش قابل‌استخراج. این قیمت تخمینی است و هزینه فرآوری، ناخالصی، عیار واقعی، افت ذوب و توافق خریدار را شامل نمی‌شود.
        {updatedAt ? ` قیمت طلا: ${new Date(updatedAt).toLocaleDateString('fa-IR')} ساعت ${new Date(updatedAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}.` : ''}
      </p>
    </section>
  )
}
