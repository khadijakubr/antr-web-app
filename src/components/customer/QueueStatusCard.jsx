import { useEffect, useState } from 'react'
import { fetchQueueInfo } from '../../lib/queue.js'
import { supabase } from '../../lib/supabase.js'
import { formatEstimateMinutes } from '../../lib/summary.js'

const STATUS_LABEL = {
  MENUNGGU: 'Menunggu',
  KONFIRMASI: 'Konfirmasi',
  TERKONFIRMASI: 'Terkonfirmasi',
  DIPANGGIL: 'Meja siap',
  SEDANG_MAKAN: 'Sedang Makan',
}

// Kartu mengambang di atas navbar. Tampil hanya bila ada antrean tersimpan.
function QueueStatusCard({ entryId }) {
  const [info, setInfo] = useState(null)
  const [status, setStatus] = useState(entryId ? 'loading' : 'idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!entryId) return undefined
    let ignore = false

    fetchQueueInfo(supabase, entryId)
      .then((data) => {
        if (ignore) return
        setInfo(data)
        setStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat antrean')
        setStatus('error')
      })

    return () => {
      ignore = true
    }
  }, [entryId, reloadKey])

  if (!entryId || status === 'idle') return null

  if (status === 'loading') {
    return (
      <section
        aria-label="Memuat status antrean"
        className="h-[74px] animate-pulse rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_32px_rgba(27,37,89,0.14)]"
      />
    )
  }

  if (status === 'error') {
    return (
      <section
        aria-label="Status antrean"
        className="flex items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-[0_12px_32px_rgba(27,37,89,0.14)]"
      >
        <p role="alert">{errorMessage}</p>
        <button
          type="button"
          onClick={() => {
            setStatus('loading')
            setErrorMessage('')
            setReloadKey((key) => key + 1)
          }}
          className="shrink-0 font-semibold underline underline-offset-4"
        >
          Coba lagi
        </button>
      </section>
    )
  }

  return (
    <section
      aria-label="Status antrean"
      className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_12px_32px_rgba(27,37,89,0.14)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-brand-muted uppercase">
            Status antrean
          </p>
          <p className="mt-0.5 truncate text-base font-bold text-brand-navy">
            {STATUS_LABEL[info.status] ?? info.status}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold tracking-tight text-brand-navy">
            #{info.displayNumber}
          </p>
          <p className="text-xs font-medium text-brand-muted">
            {info.groupsInFront === 0
              ? 'Urutan terdepan'
              : `${info.groupsInFront} antrean di depan`}{' '}
            · {formatEstimateMinutes(info.estimateMinutes)}
          </p>
        </div>
      </div>
    </section>
  )
}

export default QueueStatusCard
