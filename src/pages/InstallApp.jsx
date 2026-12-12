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

const fa = ['۱', '۲', '۳']

const GUIDES = [
  {
    key: 'android',
    title: 'راهنمای نصب در اندروید',
    logo: '/android-install-badge.png',
    logoAlt: 'لوگوی اندروید',
    groups: [
      {
        steps: [
          ['android-1', 'سایت digimadan.com را در گوشی باز کنید. در کادر «اپلیکیشن دیجی‌معدن» پایین صفحه، دکمه «نصب» را بزنید.'],
          ['android-2', 'در پنجره «نصب برنامه» که باز می‌شود، دوباره «نصب» را بزنید. اگر «لغو» را بزنید، نصب انجام نمی‌شود.'],
          ['android-3', 'در پنجره «به صفحه اصلی اضافه شود؟» دکمه «افزودن» را بزنید تا آیکون دیجی‌معدن روی گوشی قرار بگیرد.'],
        ],
      },
      {
        heading: 'اگر با دکمه «نصب» برنامه نصب نشد',
        steps: [
          ['android-menu-1', 'سایت را در مرورگر Google Chrome باز کنید و روی سه نقطه یا سه خط مرورگر بزنید. منظور منوی خود مرورگر است، نه منوی داخل سایت.'],
          ['android-menu-2', 'در منوی باز شده، «نصب و ایجاد میان‌بر» را انتخاب کنید. در بعضی گوشی‌ها نام این گزینه «افزودن به صفحه اصلی» است.'],
          ['android-menu-3', 'در آخر «افزودن» (یا «نصب») را بزنید. آیکون دیجی‌معدن به صفحه اصلی گوشی اضافه می‌شود.'],
        ],
      },
    ],
  },
  {
    key: 'iphone',
    title: 'راهنمای نصب در آیفون',
    logo: '/iphone-install-badge.png',
    logoAlt: 'لوگوی اپل',
    groups: [
      {
        steps: [
          ['iphone-1', 'سایت digimadan.com را در مرورگر Safari باز کنید و دکمه اشتراک‌گذاری پایین صفحه را بزنید. اگر آن را نمی‌بینید، اول دکمه ⋯ را بزنید.'],
          ['iphone-2', 'در منوی باز شده، گزینه Add to Home Screen (افزودن به صفحه اصلی) را بزنید. اگر آن را نمی‌بینید، منو را به بالا بکشید.'],
          ['iphone-3', 'مطمئن شوید Open as Web App روشن است و در آخر دکمه Add را بزنید.'],
        ],
      },
    ],
  },
]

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

        <nav className="install-page__jump" aria-label="انتخاب راهنمای نصب">
          {GUIDES.map((guide) => (
            <button
              key={guide.key}
              type="button"
              onClick={() => document.getElementById(`guide-${guide.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              <img src={guide.logo} alt="" />
              {guide.title}
            </button>
          ))}
        </nav>

        {GUIDES.map((guide) => (
          <div key={guide.key} id={`guide-${guide.key}`} className="install-page__steps">
            <h2>
              <img src={guide.logo} alt={guide.logoAlt} />
              {guide.title}
            </h2>
            {guide.groups.map((group) => (
              <div key={group.steps[0][0]}>
                {group.heading && <h3>{group.heading}</h3>}
                <ol>
                  {group.steps.map(([file, text], index) => (
                    <li key={file}>
                      <figure>
                        <img src={`/install-guide/${file}.webp`} alt={`${guide.title}، مرحله ${fa[index]}`} width="720" height="1280" loading="lazy" />
                        <figcaption>
                          <span aria-hidden="true">{fa[index]}</span>
                          <p>{text}</p>
                        </figcaption>
                      </figure>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        ))}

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
            <ol>
              <li>
                در مرورگر <b>Safari</b>، پایین صفحه روی علامت اشتراک‌گذاری
                <span className="install-page__step-icon" aria-label="Share">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M8 8l4-4 4 4M6 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7" /></svg>
                </span>
                بزنید.
              </li>
              <li>
                در فهرست بازشده، گزینه <b>Add to Home Screen</b> (افزودن به صفحه اصلی)
                <span className="install-page__step-icon" aria-label="Add to Home Screen">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /></svg>
                </span>
                را انتخاب کنید.
              </li>
              <li>بالای صفحه روی <b>Add</b> (افزودن) بزنید تا آیکون دیجی‌معدن روی صفحه اصلی گوشی قرار بگیرد.</li>
            </ol>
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
