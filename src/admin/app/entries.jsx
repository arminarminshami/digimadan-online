import { APP_MODE } from '../../app/appMode'
import { lazy } from 'react'
import AdminAppHome from './AdminAppHome'

const AdminDashboard = lazy(() => import('../pages/AdminDashboard'))

// در اپلیکیشن مدیریت، صفحه‌ی /admin خانه‌ی آیکونی است؛ در سایت معمولی همان داشبورد قبلی
export function AdminHomeEntry() {
  return APP_MODE ? <AdminAppHome /> : <AdminDashboard />
}
