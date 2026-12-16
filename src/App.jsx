import { Navigate, Route, Routes } from 'react-router'
import CustomerLayout from './pages/customer/CustomerLayout.jsx'
import CustomerPage from './pages/customer/CustomerPage.jsx'
import MenuPage from './pages/customer/MenuPage.jsx'
import OrdersPage from './pages/customer/OrdersPage.jsx'
import QueueStatusPage from './pages/customer/QueueStatusPage.jsx'
import HelloAPage from './pages/HelloAPage.jsx'
import HelloBPage from './pages/HelloBPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import RequireStaffAuth from './components/staff/RequireStaffAuth.jsx'
import StaffLoginPage from './pages/staff/StaffLoginPage.jsx'
import StaffPage from './pages/staff/StaffPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/r/salted" replace />} />
      <Route path="/r/salted" element={<CustomerLayout />}>
        <Route index element={<CustomerPage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="pesanan" element={<OrdersPage />} />
        <Route path="status" element={<QueueStatusPage />} />
      </Route>
      <Route path="/staff/login" element={<StaffLoginPage />} />
      <Route path="/staff" element={<RequireStaffAuth />}>
        <Route index element={<StaffPage />} />
      </Route>
      <Route path="/hello-a" element={<HelloAPage />} />
      <Route path="/hello-b" element={<HelloBPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
