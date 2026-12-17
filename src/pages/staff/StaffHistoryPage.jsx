import { useEffect, useRef, useState } from 'react'
import StaffHistoryTable from '../../components/staff/StaffHistoryTable.jsx'
import {
  fetchStaffHistory,
  subscribeToStaffHistory,
} from '../../lib/staffDashboard.js'
import { supabase } from '../../lib/supabase.js'

function StaffHistoryPage() {
  const [entries, setEntries] = useState([])
  const [status, setStatus] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const loadedRef = useRef(false)

  useEffect(() => {
    let ignore = false

    fetchStaffHistory(supabase)
      .then((data) => {
        if (ignore) return
        loadedRef.current = true
        setEntries(data)
        setErrorMessage('')
        setStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat riwayat antrean')
        setStatus(loadedRef.current ? 'ready' : 'error')
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  useEffect(() => {
    return subscribeToStaffHistory(supabase, () => {
      setReloadKey((value) => value + 1)
    })
  }, [])

  function handleRetry() {
    if (status === 'error') setStatus('loading')
    setErrorMessage('')
    setReloadKey((value) => value + 1)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-brand-navy">
          Riwayat
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Hasil antrean tamu yang sudah selesai, dilewati, atau dibatalkan.
        </p>
      </div>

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
        <StaffHistoryTable entries={entries} status={status} />
      )}
    </div>
  )
}

export default StaffHistoryPage
