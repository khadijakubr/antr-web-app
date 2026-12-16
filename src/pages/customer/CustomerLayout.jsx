import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import ArrivalConfirmPopup from '../../components/customer/ArrivalConfirmPopup.jsx'
import CustomerBottomNav from '../../components/customer/CustomerBottomNav.jsx'
import DiningScreen from '../../components/customer/DiningScreen.jsx'
import QueueStatusCard from '../../components/customer/QueueStatusCard.jsx'
import TableReadyPopup from '../../components/customer/TableReadyPopup.jsx'
import { CartProvider } from '../../context/CartContext.jsx'
import { useQueueStatus } from '../../hooks/useQueueStatus.js'
import {
  getQueueEndedNotice,
  shouldShowArrivalPopup,
  shouldShowTableReadyPopup,
} from '../../lib/arrival.js'
import {
  cancelQueue,
  clearQueueEntryId,
  confirmArrival,
  readQueueEntryId,
} from '../../lib/queue.js'
import { supabase } from '../../lib/supabase.js'

// Layout global semua halaman pelanggan: kartu status + navbar bawah.
// Halaman status punya tampilan penuh sendiri, jadi dock disembunyikan di sana.
function CustomerLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [entryId, setEntryId] = useState(() => readQueueEntryId())
  const [queueNotice, setQueueNotice] = useState('')
  const [dismissedTableReadyId, setDismissedTableReadyId] = useState(null)
  const [diningAcknowledgedId, setDiningAcknowledgedId] = useState(null)

  const handleQueueEnded = useCallback(
    (endedStatus) => {
      clearQueueEntryId()
      setEntryId('')
      setQueueNotice(getQueueEndedNotice(endedStatus))
      // Dilewati staf bisa terjadi di halaman mana pun: tampilkan layar hasil.
      if (endedStatus === 'DILEWATI') {
        navigate('/r/salted/status', {
          replace: true,
          state: { endedStatus },
        })
      }
    },
    [navigate],
  )

  useEffect(() => {
    if (!queueNotice) return undefined
    const timer = setTimeout(() => setQueueNotice(''), 5000)
    return () => clearTimeout(timer)
  }, [queueNotice])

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
  const showTableReadyPopup =
    Boolean(entryId) &&
    queueState.status === 'ready' &&
    shouldShowTableReadyPopup(queueState.info)
  const tableReadyPopupOpen =
    showTableReadyPopup &&
    dismissedTableReadyId !== (queueState.info?.id ?? null)

  const diningInfo =
    Boolean(entryId) &&
    queueState.status === 'ready' &&
    queueState.info?.status === 'SEDANG_MAKAN'
      ? queueState.info
      : null
  const showDiningScreen =
    Boolean(diningInfo) && diningAcknowledgedId !== diningInfo.id

  const handleConfirmArrival = useCallback(async () => {
    if (!entryId) throw new Error('ID antrean tidak ditemukan')
    await confirmArrival(supabase, entryId)
    refresh()
  }, [entryId, refresh])

  const handleCancelArrival = useCallback(async () => {
    if (!entryId) throw new Error('ID antrean tidak ditemukan')
    await cancelQueue(supabase, entryId)
    handleQueueEnded('DIBATALKAN')
  }, [entryId, handleQueueEnded])

  function handleDiningBackHome() {
    if (diningInfo?.id) setDiningAcknowledgedId(diningInfo.id)
    navigate('/r/salted')
  }

  const showDock =
    Boolean(entryId) &&
    location.pathname !== '/r/salted/status' &&
    !showDiningScreen

  return (
    <CartProvider>
      <div className={`min-h-screen bg-brand-bg ${showDock ? 'pb-44' : ''}`}>
        {showDiningScreen ? (
          <DiningScreen info={diningInfo} onBackHome={handleDiningBackHome} />
        ) : (
          <Outlet
            context={{ onQueueRegistered: handleQueueRegistered, queueState }}
          />
        )}

        {showDock && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="pointer-events-auto space-y-2">
              {!diningInfo && !tableReadyPopupOpen && (
                <QueueStatusCard entryId={entryId} queueState={queueState} />
              )}
              <CustomerBottomNav />
            </div>
          </div>
        )}

        {showArrivalPopup && (
          <ArrivalConfirmPopup
            info={queueState.info}
            onConfirm={handleConfirmArrival}
            onCancel={handleCancelArrival}
          />
        )}

        {tableReadyPopupOpen && (
          <TableReadyPopup
            info={queueState.info}
            onClose={() => setDismissedTableReadyId(queueState.info?.id ?? null)}
          />
        )}

        {queueNotice && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-full bg-brand-navy px-4 py-2.5 text-center text-xs font-semibold text-white shadow-[0_10px_24px_rgba(27,37,89,0.28)]"
          >
            {queueNotice}
          </div>
        )}
      </div>
    </CartProvider>
  )
}

export default CustomerLayout
