import { useEffect, useState } from 'react'
import StaffSummaryChips from '../../components/staff/StaffSummaryChips.jsx'
import { fetchStaffOverview } from '../../lib/staffDashboard.js'
import { supabase } from '../../lib/supabase.js'

function StaffQueuePage() {
  const [overview, setOverview] = useState(null)
  const [status, setStatus] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false

    fetchStaffOverview(supabase)
      .then((data) => {
        if (ignore) return
        setOverview(data)
        setStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat ringkasan antrean')
        setStatus('error')
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  function handleRetry() {
    setStatus('loading')
    setErrorMessage('')
    setReloadKey((value) => value + 1)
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

      <StaffSummaryChips
        overview={overview}
        status={status}
        errorMessage={errorMessage}
        onRetry={handleRetry}
      />

      <section className="rounded-[22px] border border-dashed border-slate-300 bg-white/70 p-8 text-sm leading-relaxed text-brand-muted">
        Tabel antrean dan tabel Sedang Makan akan tampil di sini pada task
        berikutnya.
      </section>
    </div>
  )
}

export default StaffQueuePage
