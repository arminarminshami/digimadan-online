import ProtectedRoute from './ProtectedRoute'
import AdminLayout from './AdminLayout'
import './components/AdminUI.css'

export default function AdminShell({ children }) {
  return (
    <ProtectedRoute>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  )
}
