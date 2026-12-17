import { lazy, Suspense } from 'react'
import Header from './Header'
import Footer from './Footer'
import BackButton from './BackButton'
import FloatingWhatsApp from './FloatingWhatsApp'
import InstallPrompt from './InstallPrompt'
import { APP_MODE } from '../app/appMode'

const AppLayout = lazy(() => import('../app/AppLayout'))

export default function PublicLayout({ children }) {
  // وب‌اپ نصب‌شده روی گوشی: ظاهر اپلیکیشن (نوار پایین، صفحه‌ی آیکونی و ...)
  if (APP_MODE) {
    return (
      <Suspense fallback={<div className="route-loading" role="status">در حال بارگذاری برنامه…</div>}>
        <AppLayout>{children}</AppLayout>
      </Suspense>
    )
  }

  return (
    <>
      <Header />
      <BackButton />
      <main style={{ flex: 1 }}>{children}</main>
      <Footer />
      <FloatingWhatsApp />
      <InstallPrompt />
    </>
  )
}
