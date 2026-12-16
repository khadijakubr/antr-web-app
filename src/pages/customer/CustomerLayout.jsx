import { useCallback, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import ArrivalConfirmPopup from '../../components/customer/ArrivalConfirmPopup.jsx'
import CustomerBottomNav from '../../components/customer/CustomerBottomNav.jsx'
import QueueStatusCard from '../../components/customer/QueueStatusCard.jsx'
import { CartProvider } from '../../context/CartContext.jsx'
import { useQueueStatus } from '../../hooks/useQueueStatus.js'
import { shouldShowArrivalPopup } from '../../lib/arrival.js'
import { clearQueueEntryId, confirmArrival, readQueueEntryId } from '../../lib/queue.js'
import { supabase } from '../../lib/supabase.js'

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

  const queueState = useQueueStatus(entryId, handleQueueEnded)
  const { refresh } = queueState
  const showArrivalPopup =
    Boolean(entryId) &&
    queueState.status === 'ready' &&
    shouldShowArrivalPopup(queueState.info)

  const handleConfirmArrival = useCallback(async () => {
    if (!entryId) throw new Error('ID antrean tidak ditemukan')
    await confirmArrival(supabase, entryId)
    refresh()
  }, [entryId, refresh])

  const showDock =
    Boolean(entryId) && location.pathname !== '/r/salted/status'

  return (
    <CartProvider>
      <div className={`min-h-screen bg-brand-bg ${showDock ? 'pb-44' : ''}`}>
        <Outlet context={{ onQueueRegistered: handleQueueRegistered }} />

        {showDock && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="pointer-events-auto space-y-2">
              <QueueStatusCard entryId={entryId} queueState={queueState} />
              <CustomerBottomNav />
            </div>
          </div>
        )}

        {showArrivalPopup && (
          <ArrivalConfirmPopup
            info={queueState.info}
            onConfirm={handleConfirmArrival}
          />
        )}
      </div>
    </CartProvider>
  )
}

export default CustomerLayout
