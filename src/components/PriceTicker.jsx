import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAllPrices } from '../services/priceService'
import './PriceTicker.css'

const DISPLAY_KEYS = ['ir_gold_24k', 'cu', 'xagusd', 'pb', 'zn', 'mn']
const BOARD_KEYS = ['usd', 'ir_gold_18k', 'ir_gold_24k', 'ir_coin_emami', 'ir_coin_half', 'ir_coin_quarter', 'cu', 'xagusd', 'pb', 'zn', 'mn']
const formatPrice = (value) => Number(value).toLocaleString('fa-IR', { maximumFractionDigits: 2 })
const formatDisplayPrice = (item, value) => item.unit?.includes('دلار') ? `$${formatPrice(value)}` : formatPrice(value)

export default function PriceTicker({ variant = 'default' }) {
  const [items, setItems] = useState([])

  useEffect(() => {
    let alive = true
    const load = () => getAllPrices().then((rows) => {
      if (!alive) return
      const keys = variant === 'board' ? BOARD_KEYS : DISPLAY_KEYS
      setItems(keys.map((key) => rows.find((item) => item.key === key)).filter(Boolean))
    }).catch(() => {})
    load()
    const timer = setInterval(load, 5 * 60e3)
    return () => { alive = false; clearInterval(timer) }
  }, [variant])

  if (!items.length) return null
  const renderItems = [...items, ...items]

  const renderPriceItem = (item, index) => {
    const value = item.price_values?.[0] || item.price_values || {}
    const price = Number(value.current_value)
    if (!price) return null
    const change = value.change_percent == null ? null : Number(value.change_percent)
    return (
      <span className="price-ticker__item" key={`${item.key}-${index}`}>
        <span className="price-ticker__label">{item.label_fa}</span>
        <span className="price-ticker__value">{formatDisplayPrice(item, price)}</span>
        <span className="price-ticker__unit">{item.unit}</span>
        {change != null && <span className={`price-ticker__change ${change >= 0 ? 'price-ticker__change--up' : 'price-ticker__change--down'}`}>
          {change >= 0 ? '▲' : '▼'} {formatPrice(Math.abs(change))}٪
        </span>}
      </span>
    )
  }

  return (
    <Link to="/prices" className={`price-ticker${variant === 'board' || variant === 'app-board' ? ' price-ticker--board' : ''}`} aria-label="مشاهده مرجع قیمت بازار معدن ایران">
      <span className="price-ticker__track">{renderItems.map(renderPriceItem)}</span>
      {(variant === 'board' || variant === 'app-board') && (
        <span className="price-ticker__fixed" aria-label="جدول ثابت قیمت‌ها">
          <span className="price-ticker__fixed-row price-ticker__fixed-row--head">
            <span>نام کالا</span><span>قیمت آنلاین</span><span>میزان تغییر</span>
          </span>
          {items.map((item, index) => {
            const value = item.price_values?.[0] || item.price_values || {}
            const price = Number(value.current_value)
            if (!price) return null
            const change = value.change_percent == null ? null : Number(value.change_percent)
            const isUp = change != null && change >= 0
            return (
              <span className="price-ticker__fixed-row" key={`fixed-${item.key}-${index}`}>
                <span className="price-ticker__fixed-name">{item.label_fa}</span>
                <span className="price-ticker__fixed-price">{formatDisplayPrice(item, price)} <small>{item.unit}</small></span>
                <span className={`price-ticker__fixed-change ${change == null ? '' : isUp ? 'is-up' : 'is-down'}`}>
                  {change == null ? '—' : `${isUp ? '▲' : '▼'} ${formatPrice(Math.abs(change))}٪`}
                </span>
              </span>
            )
          })}
        </span>
      )}
    </Link>
  )
}
