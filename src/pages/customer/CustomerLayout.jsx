import { useCallback, useState } from 'react'
import { Outlet } from 'react-router'
import CustomerBottomNav from '../../components/customer/CustomerBottomNav.jsx'
import QueueStatusCard from '../../components/customer/QueueStatusCard.jsx'
import { clearQueueEntryId, readQueueEntryId } from '../../lib/queue.js'

// Layout global semua halaman pelanggan: kartu status + navbar bawah.
function CustomerLayout() {
  const [entryId, setEntryId] = useState(() => readQueueEntryId())

  const handleQueueEnded = useCallback(() => {
    clearQueueEntryId()
    setEntryId('')
  }, [])

  return (
    <div className={`min-h-screen bg-brand-bg ${entryId ? 'pb-44' : ''}`}>
      <Outlet />

      {entryId && (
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
  )
}

export default CustomerLayout
