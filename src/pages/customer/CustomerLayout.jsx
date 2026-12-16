import { useCallback, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import CustomerBottomNav from '../../components/customer/CustomerBottomNav.jsx'
import QueueStatusCard from '../../components/customer/QueueStatusCard.jsx'
import { CartProvider } from '../../context/CartContext.jsx'
import { clearQueueEntryId, readQueueEntryId } from '../../lib/queue.js'

// Layout global semua halaman pelanggan: kartu status + navbar bawah.
// Halaman status punya tampilan penuh sendiri, jadi dock disembunyikan di sana.
function CustomerLayout() {
  const location = useLocation()
  const [entryId, setEntryId] = useState(() => readQueueEntryId())

  const handleQueueEnded = useCallback(() => {
    clearQueueEntryId()
    setEntryId('')
  }, [])

  // Layout tetap terpasang saat pindah rute; halaman pendaftaran mengabari
  // layout lewat Outlet context agar dock langsung tampil tanpa refresh.
  const handleQueueRegistered = useCallback((id) => {
    if (id) setEntryId(String(id))
  }, [])

  const showDock =
    Boolean(entryId) && location.pathname !== '/r/salted/status'

  return (
    <CartProvider>
      <div className={`min-h-screen bg-brand-bg ${showDock ? 'pb-44' : ''}`}>
        <Outlet context={{ onQueueRegistered: handleQueueRegistered }} />

        {showDock && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="pointer-events-auto space-y-2">
              <QueueStatusCard
                entryId={entryId}
                onEnded={handleQueueEnded}
              />
              <CustomerBottomNav />
            </div>
          </div>
        )}
      </div>
    </CartProvider>
  )
}

export default CustomerLayout
