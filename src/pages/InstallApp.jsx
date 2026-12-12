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

const platformWalkthroughs = [
  {
    id: 'android',
    title: 'راهنمای تصویری نصب در اندروید',
    logo: '/android-install-badge.png',
    steps: [
      { image: '/android-install-step-1.jpg', alt: 'مرحله اول نصب در اندروید؛ باز کردن منوی سه‌نقطه مرورگر', title: '۱. منوی مرورگر را باز کنید', description: 'سایت digimadan.com را در مرورگر گوشی باز کنید. سپس منوی سه‌نقطه یا سه‌خطِ خود مرورگر را بزنید؛ منظور منوی مرورگر است، نه منوی داخل سایت.' },
      { image: '/android-install-step-2.jpg', alt: 'مرحله دوم نصب در اندروید؛ انتخاب نصب یا ایجاد میان‌بر', title: '۲. گزینه نصب را انتخاب کنید', description: 'در منوی بازشده روی «نصب» یا «نصب و ایجاد میان‌بر» بزنید. بسته به مدل گوشی و مرورگر، ممکن است نام گزینه «افزودن به صفحه اصلی» باشد.' },
      { image: '/android-install-step-3.jpg', alt: 'مرحله سوم نصب در اندروید؛ افزودن آیکون دیجی‌معدن به صفحه اصلی', title: '۳. افزودن را تأیید کنید', description: 'اگر پیام تأیید نمایش داده شد، «افزودن» را بزنید. آیکون دیجی‌معدن روی صفحه اصلی گوشی قرار می‌گیرد و می‌توانید آن را مانند یک برنامه باز کنید.' },
    ],
  },
  {
    id: 'iphone',
    title: 'راهنمای تصویری نصب در آیفون',
    logo: '/iphone-install-badge.png',
    steps: [
      { image: '/iphone-install-step-1.jpg', alt: 'مرحله اول نصب در آیفون؛ باز کردن سایت در Safari و لمس دکمه اشتراک‌گذاری', title: '۱. سایت را در Safari باز کنید', description: 'در مرورگر Safari به digimadan.com بروید. دکمه اشتراک‌گذاری را که در نوار پایین صفحه قرار دارد لمس کنید.' },
      { image: '/iphone-install-step-2.jpg', alt: 'مرحله دوم نصب در آیفون؛ انتخاب Add to Home Screen از منوی Safari', title: '۲. افزودن به صفحه اصلی را انتخاب کنید', description: 'در منوی اشتراک‌گذاری، گزینه «Add to Home Screen» (افزودن به صفحه اصلی) را انتخاب کنید. اگر آن را نمی‌بینید، منو را به سمت بالا بکشید تا گزینه‌های پایین‌تر نمایان شوند.' },
      { image: '/iphone-install-step-3.jpg', alt: 'مرحله سوم نصب در آیفون؛ روشن بودن Open as Web App و زدن Add', title: '۳. گزینه وب‌اپ را روشن کنید و Add را بزنید', description: 'در صفحه افزودن، روشن‌بودن «Open as Web App» را بررسی کنید؛ سپس بالای صفحه روی «Add» بزنید. آیکون دیجی‌معدن به صفحه اصلی گوشی اضافه می‌شود.' },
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
      setMessage('اگر نصب خودکار در دسترس نیست، مراحل تصویری نصب در آیفون یا اندروید را در پایین صفحه دنبال کنید.')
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

        <div className="install-page__video-wrap">
          <h2>فیلم آموزشی نصب اپلیکیشن</h2>
          <div className="install-page__videos">
            <div className="install-page__video-card">
              <div className="install-page__video-title">
                <img src="/android-install-badge.png" alt="لوگوی اندروید" />
                <strong>اندروید</strong>
              </div>
              <video className="install-page__video" controls playsInline preload="metadata" poster="/icon-512.png" aria-label="فیلم آموزشی نصب اپلیکیشن دیجی‌معدن در اندروید">
                <source src="/digimadan-install-android.mp4" type="video/mp4" />
                مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
              </video>
              <p>فیلم آموزشی نصب در اندروید</p>
            </div>
            <div className="install-page__video-card">
              <div className="install-page__video-title">
                <img src="/iphone-install-badge.png" alt="لوگوی اپل" />
                <strong>آیفون</strong>
              </div>
              <video className="install-page__video" controls playsInline preload="metadata" poster="/icon-512.png" aria-label="فیلم آموزشی نصب اپلیکیشن دیجی‌معدن در آیفون">
                <source src="/digimadan-install-iphone.mp4" type="video/mp4" />
                مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
              </video>
              <p>فیلم آموزشی نصب در آیفون</p>
            </div>
          </div>
        </div>

        <div className="install-page__walkthroughs">
          {platformWalkthroughs.map((guide) => (
            <section className="install-page__walkthrough" key={guide.id} aria-labelledby={`${guide.id}-install-heading`}>
              <div className="install-page__walkthrough-heading">
                <img src={guide.logo} alt="" aria-hidden="true" />
                <h2 id={`${guide.id}-install-heading`}>{guide.title}</h2>
              </div>
              <ol className="install-page__walkthrough-steps">
                {guide.steps.map((step) => (
                  <li className="install-page__walkthrough-step" key={step.image}>
                    <img
                      className="install-page__walkthrough-image"
                      src={step.image}
                      alt={step.alt}
                      width="720"
                      height="1280"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="install-page__walkthrough-copy">
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        {installed ? (
          <div className="install-page__success" role="status">اپلیکیشن روی این دستگاه نصب شده است.</div>
        ) : (
          <button type="button" className="install-page__button" onClick={installApp}>
            نصب اپلیکیشن دیجی‌معدن
          </button>
        )}

        {message && <p className="install-page__message" role="status">{message}</p>}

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
