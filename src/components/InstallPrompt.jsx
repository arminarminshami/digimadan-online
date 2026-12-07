import { useEffect, useState } from 'react'
import './InstallPrompt.css'

const DISMISS_KEY = 'dm_install_dismissed_at'
const DISMISS_DAYS = 14

function isStandalone() {
  return (
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true
  )
}

function isIOS() {
  const ua = window.navigator.userAgent || ''
  const iPadOS = ua.includes('Macintosh') && 'ontouchend' in document
  return /iPhone|iPad|iPod/.test(ua) || iPadOS
}

function recentlyDismissed(key) {
  try {
    const t = Number(localStorage.getItem(key) || 0)
    return t && Date.now() - t < DISMISS_DAYS * 86400e3
  } catch {
    return false
  }
}

// پیشنهاد نصب وب‌اپلیکیشن؛ روی موبایل پس از ورود نمایش داده می‌شود
export default function InstallPrompt({ variant = 'user' }) {
  const admin = variant === 'admin'
  const dismissKey = admin ? DISMISS_KEY + '_admin' : DISMISS_KEY
  const [deferred, setDeferred] = useState(null) // رویداد نصب اندروید/کروم
  const [visible, setVisible] = useState(false)
  const ios = typeof window !== 'undefined' && isIOS()

  useEffect(() => {
    if (isStandalone() || recentlyDismissed(dismissKey)) return undefined
    if (!window.matchMedia('(max-width: 820px)').matches) return undefined

    let timer
    function onBefore(e) {
      e.preventDefault()
      setDeferred(e)
    }
    function onInstalled() {
      setVisible(false)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onBefore)
    window.addEventListener('appinstalled', onInstalled)

    // در بعضی مرورگرها beforeinstallprompt ارسال نمی‌شود؛ پنجره همچنان
    // نمایش داده می‌شود و دکمه کاربر را به راهنمای کامل نصب می‌برد.
    timer = setTimeout(() => setVisible(true), 1800)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onBefore)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function dismiss() {
    setVisible(false)
    try {
      localStorage.setItem(dismissKey, String(Date.now()))
    } catch {
      /* بدون ذخیره‌سازی هم مشکلی نیست */
    }
  }

  async function install() {
    if (!deferred) {
      window.location.assign('/install')
      return
    }
    deferred.prompt()
    try {
      await deferred.userChoice
    } catch {
      /* نادیده */
    }
    setDeferred(null)
    setVisible(false)
  }

  if (!visible) return null
  return (
    <div className="install-prompt" role="dialog" aria-label={admin ? 'نصب اپلیکیشن مدیریت دیجی‌معدن' : 'نصب اپلیکیشن دیجی‌معدن'}>
      <img src={admin ? '/admin-icon-192.png' : '/icon-192.png'} alt="" className="install-prompt__icon" />
      <div className="install-prompt__text">
        <strong>{admin ? 'اپلیکیشن مدیریت دیجی‌معدن' : 'اپلیکیشن دیجی‌معدن'}</strong>
        {ios ? (
          <span>
            در Safari دکمه‌ی اشتراک‌گذاری
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4M8 8l4-4 4 4M6 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7" />
            </svg>
            را بزنید و «افزودن به صفحه اصلی» را انتخاب کنید.
          </span>
        ) : (
          <span>
            {admin
              ? 'با نصب، پنل مدیریت را مثل یک اپلیکیشن از صفحه اصلی گوشی باز کنید و سایت را مدیریت کنید.'
              : 'با نصب، دیجی‌معدن را مثل یک اپلیکیشن از صفحه اصلی گوشی باز کنید.'}
          </span>
        )}
      </div>
      <button type="button" className="install-prompt__btn" onClick={install}>
        {deferred ? 'نصب' : 'راهنمای نصب'}
      </button>
      <button type="button" className="install-prompt__close" onClick={dismiss} aria-label="بستن">
        ×
      </button>
    </div>
  )
}
