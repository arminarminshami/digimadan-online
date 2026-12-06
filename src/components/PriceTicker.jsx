import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAllPrices } from '../services/priceService'
import './PriceTicker.css'

const DISPLAY_KEYS = ['ir_gold_24k', 'cu', 'xagusd', 'pb', 'zn', 'mn']
const formatPrice = (value) => Number(value).toLocaleString('fa-IR', { maximumFractionDigits: 2 })

export default function PriceTicker({ variant = 'default' }) {
  const [items, setItems] = useState([])

  useEffect(() => {
    let alive = true
    const load = () => getAllPrices().then((rows) => {
      if (!alive) return
      setItems(DISPLAY_KEYS.map((key) => rows.find((item) => item.key === key)).filter(Boolean))
    }).catch(() => {})
    load()
    const timer = setInterval(load, 5 * 60e3)
    return () => { alive = false; clearInterval(timer) }
  }, [])

  if (!items.length) return null
  const renderItems = [...items, ...items]

  return (
    <Link to="/prices" className={`price-ticker${variant === 'board' ? ' price-ticker--board' : ''}`} aria-label="مشاهده قیمت فلزات">
      <span className="price-ticker__track">
        {renderItems.map((item, index) => {
          const value = item.price_values?.[0] || item.price_values || {}
          const price = Number(value.current_value)
          if (!price) return null
          const change = value.change_percent == null ? null : Number(value.change_percent)
          return (
            <span className="price-ticker__item" key={`${item.key}-${index}`}>
              <span className="price-ticker__label">{item.label_fa}</span>
              <span className="price-ticker__value">{formatPrice(price)}</span>
              <span className="price-ticker__unit">{item.unit}</span>
              {change != null && <span className={`price-ticker__change ${change >= 0 ? 'price-ticker__change--up' : 'price-ticker__change--down'}`}>
                {change >= 0 ? '▲' : '▼'} {formatPrice(Math.abs(change))}٪
              </span>}
            </span>
          )
        })}
      </span>
    </Link>
  )
}
