import { Navigate, Route, Routes } from 'react-router'
import CustomerPage from './pages/customer/CustomerPage.jsx'
import MenuPage from './pages/customer/MenuPage.jsx'
import HelloAPage from './pages/HelloAPage.jsx'
import HelloBPage from './pages/HelloBPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import StaffPage from './pages/staff/StaffPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/r/salted" replace />} />
      <Route path="/r/salted" element={<CustomerPage />} />
      <Route path="/r/salted/menu" element={<MenuPage />} />
      <Route path="/staff" element={<StaffPage />} />
      <Route path="/hello-a" element={<HelloAPage />} />
      <Route path="/hello-b" element={<HelloBPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
