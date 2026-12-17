import { useCallback, useState } from 'react'
import { Outlet } from 'react-router'
import StaffDetailPanel from '../../components/staff/StaffDetailPanel.jsx'
import StaffSidebar from '../../components/staff/StaffSidebar.jsx'
import StaffTopbar from '../../components/staff/StaffTopbar.jsx'

// Layout tablet lanskap dashboard staf: sidebar kiri, topbar, area utama, panel kanan.
function StaffDashboardLayout() {
  const [selectedEntry, setSelectedEntry] = useState(null)

  // Saat data dashboard dimuat ulang (real-time), segarkan pelanggan terpilih.
  const syncSelectedEntries = useCallback((entries = []) => {
    setSelectedEntry((current) => {
      if (!current) return current
      return entries.find((entry) => entry.id === current.id) ?? null
    })
  }, [])

  return (
    <div className="flex min-h-screen bg-brand-bg text-brand-ink">
      <StaffSidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <StaffTopbar />

        <div className="flex flex-1 items-stretch gap-5 p-5 xl:gap-6 xl:p-6">
          <main className="min-w-0 flex-1">
            <Outlet
              context={{
                selectedEntry,
                onSelectEntry: setSelectedEntry,
                syncSelectedEntries,
              }}
            />
          </main>
          <StaffDetailPanel entry={selectedEntry} />
        </div>
      </div>
    </div>
  )
}

export default StaffDashboardLayout
