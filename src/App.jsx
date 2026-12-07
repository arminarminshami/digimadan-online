import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './admin/AuthContext'
import ProtectedRoute from './admin/ProtectedRoute'
import AdminLayout from './admin/AdminLayout'
import PublicLayout from './components/PublicLayout'

import { HomeEntry, DashboardEntry, ServicesEntry, PostAdEntry } from './app/entries'
const Ads = lazy(() => import('./pages/Ads'))
const AdDetail = lazy(() => import('./pages/AdDetail'))
const Minerals = lazy(() => import('./pages/Minerals'))
const Auctions = lazy(() => import('./pages/Auctions'))
const AuctionDetail = lazy(() => import('./pages/AuctionDetail'))
const AuctionParticipate = lazy(() => import('./pages/AuctionParticipate'))
const SearchResults = lazy(() => import('./pages/SearchResults'))
const SubmitAd = lazy(() => import('./pages/SubmitAd'))
const Prices = lazy(() => import('./pages/Prices'))
const News = lazy(() => import('./pages/News'))
const Articles = lazy(() => import('./pages/Articles'))
const ArticleDetail = lazy(() => import('./pages/ArticleDetail'))
const ContentPage = lazy(() => import('./pages/ContentPage'))
import AboutContent from './lib/AboutContent'
const Contact = lazy(() => import('./pages/Contact'))
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Links = lazy(() => import('./pages/Links'))
const LabEquipment = lazy(() => import('./pages/LabEquipment'))
const InstallApp = lazy(() => import('./pages/InstallApp'))

const AdminLogin = lazy(() => import('./admin/pages/AdminLogin'))
const AdminDashboard = lazy(() => import('./admin/pages/AdminDashboard'))
import { AdminHomeEntry } from './admin/app/entries'
const AdminAdsList = lazy(() => import('./admin/pages/AdminAdsList'))
const AdminAdForm = lazy(() => import('./admin/pages/AdminAdForm'))
const AdminUsersList = lazy(() => import('./admin/pages/AdminUsersList'))
const AdminUserForm = lazy(() => import('./admin/pages/AdminUserForm'))
const AdminBanners = lazy(() => import('./admin/pages/AdminBanners'))
const AdminSettings = lazy(() => import('./admin/pages/AdminSettings'))
const AdminSmsLog = lazy(() => import('./admin/pages/AdminSmsLog'))
const AdminBulkSms = lazy(() => import('./admin/pages/AdminBulkSms'))
const AdminAuctionsList = lazy(() => import('./admin/pages/AdminAuctionsList'))
const AdminAuctionForm = lazy(() => import('./admin/pages/AdminAuctionForm'))
const AdminAuctionParticipants = lazy(() => import('./admin/pages/AdminAuctionParticipants'))
const AdminSmsPatterns = lazy(() => import('./admin/pages/AdminSmsPatterns'))
const AdminPrices = lazy(() => import('./admin/pages/AdminPrices'))
const AdminInstagram = lazy(() => import('./admin/pages/AdminInstagram'))
const AdminWallets = lazy(() => import('./admin/pages/AdminWallets'))
const AdminContent = lazy(() => import('./admin/pages/AdminContent'))
const AdminPagesList = lazy(() => import('./admin/pages/AdminPagesList'))
const AdminPageForm = lazy(() => import('./admin/pages/AdminPageForm'))
const AdminLabEquipment = lazy(() => import('./admin/pages/AdminLabEquipment'))

// Old /messages links (e.g. from before the chat moved into the user panel) now
// redirect into the dashboard's "پیام‌ها و گفتگو" tab, keeping the thread id if present.
function LegacyMessagesRedirect() {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const thread = params.get('thread')
  const target = thread ? `/dashboard?tab=messages&thread=${thread}` : '/dashboard?tab=messages'
  return <Navigate to={target} replace />
}

// هر بار مسیر عوض می‌شود (کلیک روی لینک/منو)، صفحه از بالا نمایش داده شود
// نه از همان جایی که صفحه‌ی قبلی اسکرول شده بود.
function ScrollToTop() {
  const location = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  return null
}

function AdminShell({ children }) {
  return (
    <ProtectedRoute>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <Suspense fallback={<div className="route-loading" role="status">در حال بارگذاری صفحه…</div>}>
      <Routes>
        {/* Public site */}
        <Route path="/" element={<PublicLayout><HomeEntry /></PublicLayout>} />
        <Route path="/app/services" element={<PublicLayout><ServicesEntry /></PublicLayout>} />
        <Route path="/app/post-ad" element={<PublicLayout><PostAdEntry /></PublicLayout>} />
        <Route path="/ads" element={<PublicLayout><Ads /></PublicLayout>} />
        <Route path="/ads/:id" element={<PublicLayout><AdDetail /></PublicLayout>} />
        <Route path="/auctions" element={<PublicLayout><Auctions /></PublicLayout>} />
        <Route path="/auctions/:id" element={<PublicLayout><AuctionDetail /></PublicLayout>} />
        <Route path="/auctions/:id/participate" element={<PublicLayout><AuctionParticipate /></PublicLayout>} />
        <Route path="/minerals" element={<PublicLayout><Minerals /></PublicLayout>} />
        <Route path="/search" element={<PublicLayout><SearchResults /></PublicLayout>} />
        <Route path="/page/:slug" element={<PublicLayout><ContentPage /></PublicLayout>} />
        <Route path="/submit-ad" element={<PublicLayout><SubmitAd /></PublicLayout>} />
        <Route path="/dashboard" element={<PublicLayout><DashboardEntry /></PublicLayout>} />
        <Route path="/messages" element={<LegacyMessagesRedirect />} />
        <Route path="/prices" element={<PublicLayout><Prices /></PublicLayout>} />
        <Route path="/lab-equipment" element={<PublicLayout><LabEquipment /></PublicLayout>} />
        <Route
          path="/about"
          element={
            <PublicLayout>
              <ContentPage slug="about" fallbackTitle="درباره ما" fallbackContent={<AboutContent />} />
            </PublicLayout>
          }
        />
        <Route
          path="/news"
          element={<PublicLayout><News /></PublicLayout>}
        />
        <Route path="/articles" element={<PublicLayout><Articles /></PublicLayout>} />
        <Route path="/articles/:slug" element={<PublicLayout><ArticleDetail /></PublicLayout>} />
        <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
        <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
        <Route path="/install" element={<PublicLayout><InstallApp /></PublicLayout>} />

        {/* Admin auth */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Admin panel (protected) */}
        <Route path="/admin" element={<AdminShell><AdminHomeEntry /></AdminShell>} />
        <Route path="/admin/stats" element={<AdminShell><AdminDashboard /></AdminShell>} />
        <Route path="/admin/ads" element={<AdminShell><AdminAdsList /></AdminShell>} />
        <Route path="/admin/ads/new" element={<AdminShell><AdminAdForm /></AdminShell>} />
        <Route path="/admin/ads/:id/edit" element={<AdminShell><AdminAdForm /></AdminShell>} />
        <Route path="/admin/auctions" element={<AdminShell><AdminAuctionsList /></AdminShell>} />
        <Route path="/admin/auctions/new" element={<AdminShell><AdminAuctionForm /></AdminShell>} />
        <Route path="/admin/auctions/:id/edit" element={<AdminShell><AdminAuctionForm /></AdminShell>} />
        <Route path="/admin/auctions/:id/participants" element={<AdminShell><AdminAuctionParticipants /></AdminShell>} />
        <Route path="/admin/users" element={<AdminShell><AdminUsersList /></AdminShell>} />
        <Route path="/admin/users/new" element={<AdminShell><AdminUserForm /></AdminShell>} />
        <Route path="/admin/users/:id/edit" element={<AdminShell><AdminUserForm /></AdminShell>} />
        <Route path="/admin/banners" element={<AdminShell><AdminBanners /></AdminShell>} />
        <Route path="/admin/send-sms" element={<AdminShell><AdminBulkSms /></AdminShell>} />
        <Route path="/admin/sms-patterns" element={<AdminShell><AdminSmsPatterns /></AdminShell>} />
        <Route path="/admin/sms" element={<AdminShell><AdminSmsLog /></AdminShell>} />
        <Route path="/admin/wallets" element={<AdminShell><AdminWallets /></AdminShell>} />
        <Route path="/admin/prices" element={<AdminShell><AdminPrices /></AdminShell>} />
        <Route path="/admin/instagram" element={<AdminShell><AdminInstagram /></AdminShell>} />
        <Route path="/admin/settings" element={<AdminShell><AdminSettings /></AdminShell>} />
        <Route path="/admin/content" element={<AdminShell><AdminContent /></AdminShell>} />
        <Route path="/admin/lab-equipment" element={<AdminShell><AdminLabEquipment /></AdminShell>} />
        <Route path="/admin/pages" element={<AdminShell><AdminPagesList /></AdminShell>} />
        <Route path="/admin/pages/new" element={<AdminShell><AdminPageForm /></AdminShell>} />
        <Route path="/admin/pages/:id/edit" element={<AdminShell><AdminPageForm /></AdminShell>} />

        {/* صفحه لینک‌ها (QR) — بدون هدر و فوتر سایت */}
        <Route path="/links" element={<Links />} />

        <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
      </Routes>
      </Suspense>
    </AuthProvider>
  )
}
