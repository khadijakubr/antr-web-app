import { Outlet } from 'react-router'
import StaffDetailPanel from '../../components/staff/StaffDetailPanel.jsx'
import StaffSidebar from '../../components/staff/StaffSidebar.jsx'
import StaffTopbar from '../../components/staff/StaffTopbar.jsx'

// Layout tablet lanskap dashboard staf: sidebar kiri, topbar, area utama, panel kanan.
function StaffDashboardLayout() {
  return (
    <div className="flex min-h-screen bg-brand-bg text-brand-ink">
      <StaffSidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <StaffTopbar />

        <div className="flex flex-1 items-stretch gap-5 p-5 xl:gap-6 xl:p-6">
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
          <StaffDetailPanel />
        </div>
      </div>
    </div>
  )
}

export default StaffDashboardLayout
