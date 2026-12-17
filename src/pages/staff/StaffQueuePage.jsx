import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router'
import SkipCustomerDialog from '../../components/staff/SkipCustomerDialog.jsx'
import StaffQueueTables from '../../components/staff/StaffQueueTables.jsx'
import StaffSummaryChips from '../../components/staff/StaffSummaryChips.jsx'
import {
  callCustomer,
  canCallCustomer,
  canFinishCustomer,
  canSeatCustomer,
  fetchStaffDashboard,
  finishCustomer,
  seatCustomer,
  skipCustomer,
  subscribeToStaffQueue,
} from '../../lib/staffDashboard.js'
import { supabase } from '../../lib/supabase.js'

const EMPTY_DASHBOARD = {
  restaurantId: null,
  overview: null,
  queueEntries: [],
  diningEntries: [],
}

function StaffQueuePage() {
  const outletContext = useOutletContext() ?? {}
  const {
    selectedEntry,
    onSelectEntry,
    syncSelectedEntries,
  } = outletContext
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD)
  const [status, setStatus] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [callingId, setCallingId] = useState('')
  const [seatingId, setSeatingId] = useState('')
  const [finishingId, setFinishingId] = useState('')
  const [skipTarget, setSkipTarget] = useState(null)
  const [skippingId, setSkippingId] = useState('')
  const loadedRef = useRef(false)

  useEffect(() => {
    let ignore = false

    fetchStaffDashboard(supabase)
      .then((data) => {
        if (ignore) return
        loadedRef.current = true
        setDashboard(data)
        syncSelectedEntries?.([...data.queueEntries, ...data.diningEntries])
        setErrorMessage('')
        setStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat data antrean')
        setStatus(loadedRef.current ? 'ready' : 'error')
      })

    return () => {
      ignore = true
    }
  }, [reloadKey, syncSelectedEntries])

  useEffect(() => {
    return subscribeToStaffQueue(supabase, () => {
      setReloadKey((value) => value + 1)
    })
  }, [])

  function handleRetry() {
    if (status === 'error') setStatus('loading')
    setErrorMessage('')
    setReloadKey((value) => value + 1)
  }

  async function handleCall(entry) {
    if (callingId || seatingId || !canCallCustomer(entry.status)) return

    setCallingId(entry.id)
    setErrorMessage('')
    try {
      await callCustomer(supabase, entry.id)
      setReloadKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(error.message || 'Gagal memanggil pelanggan')
    } finally {
      setCallingId('')
    }
  }

  async function handleSeat(entry) {
    if (callingId || seatingId || !canSeatCustomer(entry.status)) return

    setSeatingId(entry.id)
    setErrorMessage('')
    try {
      await seatCustomer(supabase, entry.id)
      setReloadKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menandai tamu sudah duduk')
    } finally {
      setSeatingId('')
    }
  }

  async function handleFinish(entry) {
    if (finishingId || callingId || seatingId || !canFinishCustomer(entry.status)) return

    setFinishingId(entry.id)
    setErrorMessage('')
    try {
      await finishCustomer(supabase, entry.id)
      setReloadKey((value) => value + 1)
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menandai selesai makan')
    } finally {
      setFinishingId('')
    }
  }

  async function handleSkipConfirm() {
    if (!skipTarget || skippingId) return
    const targetId = skipTarget.id
    setSkippingId(targetId)
    try {
      await skipCustomer(supabase, targetId)
      setSkipTarget(null)
      setReloadKey((value) => value + 1)
    } finally {
      setSkippingId('')
    }
  }

  function handleSkipClose() {
    if (skippingId) return
    setSkipTarget(null)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-brand-navy">
          Antrean
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Pantau antrean dan tamu yang sedang makan secara langsung.
        </p>
      </div>

      <StaffSummaryChips overview={dashboard.overview} status={status} />

      {errorMessage && status !== 'loading' && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="shrink-0 cursor-pointer font-semibold underline underline-offset-4"
          >
            Coba lagi
          </button>
        </div>
      )}

      {(status === 'loading' || status === 'ready') && (
        <StaffQueueTables
          queueEntries={dashboard.queueEntries}
          diningEntries={dashboard.diningEntries}
          status={status}
          onCall={handleCall}
          callingId={callingId}
          onSeat={handleSeat}
          seatingId={seatingId}
          onFinish={handleFinish}
          finishingId={finishingId}
          onSkip={setSkipTarget}
          skippingId={skippingId}
          selectedEntryId={selectedEntry?.id ?? ''}
          onSelectEntry={onSelectEntry}
        />
      )}

      {skipTarget && (
        <SkipCustomerDialog
          entry={skipTarget}
          onClose={handleSkipClose}
          onConfirm={handleSkipConfirm}
        />
      )}
    </div>
  )
}

export default StaffQueuePage
