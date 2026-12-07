import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './InstallApp.css'

function isStandalone() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  )
}

function isIOS() {
  const ua = window.navigator.userAgent || ''
  const iPadOS = ua.includes('Macintosh') && 'ontouchend' in document
  return /iPhone|iPad|iPod/.test(ua) || iPadOS
}

export default function InstallApp() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [installed, setInstalled] = useState(false)
  const [ios, setIos] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    setInstalled(isStandalone())
    setIos(isIOS())

    function handleBeforeInstallPrompt(event) {
      event.preventDefault()
      setDeferredPrompt(event)
    }

    function handleInstalled() {
      setInstalled(true)
      setDeferredPrompt(null)
      setMessage('اپلیکیشن دیجی‌معدن با موفقیت نصب شد.')
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  async function installApp() {
    if (!deferredPrompt) {
      setMessage('اگر دکمه نصب نمایش داده نشد، منوی مرورگر را باز کنید و گزینه «افزودن به صفحه اصلی» یا «Install app» را بزنید.')
      return
    }

    deferredPrompt.prompt()
    try {
      const choice = await deferredPrompt.userChoice
      if (choice?.outcome === 'accepted') setMessage('در حال نصب اپلیکیشن دیجی‌معدن…')
    } catch {
      setMessage('نصب لغو شد. هر زمان خواستید دوباره دکمه نصب را بزنید.')
    }
    setDeferredPrompt(null)
  }

  return (
    <section className="install-page">
      <div className="install-page__card">
        <div className="install-page__icon-wrap">
          <img src="/icon-192.png" alt="لوگوی دیجی‌معدن" className="install-page__icon" />
        </div>
        <span className="install-page__eyebrow">اپلیکیشن تحت وب دیجی‌معدن</span>
        <h1>دیجی‌معدن را روی گوشی نصب کنید</h1>
        <p className="install-page__lead">
          با نصب اپلیکیشن، آگهی‌های معدنی، قیمت‌های بازار و خدمات دیجی‌معدن را سریع‌تر و مثل یک برنامه از صفحه اصلی گوشی باز کنید.
        </p>

        {installed ? (
          <div className="install-page__success" role="status">اپلیکیشن روی این دستگاه نصب شده است.</div>
        ) : (
          <button type="button" className="install-page__button" onClick={installApp}>
            نصب اپلیکیشن دیجی‌معدن
          </button>
        )}

        {message && <p className="install-page__message" role="status">{message}</p>}

        {ios && !installed && (
          <div className="install-page__guide">
            <strong>راهنمای نصب در آیفون</strong>
            <p>در Safari روی دکمه اشتراک‌گذاری بزنید، سپس «افزودن به صفحه اصلی» را انتخاب کنید و در پایان «افزودن» را بزنید.</p>
          </div>
        )}

        {!ios && !installed && (
          <p className="install-page__hint">اگر پنجره نصب باز نشد، منوی سه‌نقطه مرورگر را باز کنید و گزینه «Install app» یا «افزودن به صفحه اصلی» را انتخاب کنید.</p>
        )}

        <div className="install-page__links">
          <Link to="/">بازگشت به صفحه اصلی</Link>
          <Link to="/ads">مشاهده آگهی‌ها</Link>
        </div>
      </div>
    </section>
  )
}
