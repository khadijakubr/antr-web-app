import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { fetchQueueName } from '../../lib/queue.js'
import { getQueueStatusMeta } from '../../lib/queueStatus.js'
import { supabase } from '../../lib/supabase.js'
import { formatEstimateMinutes } from '../../lib/summary.js'
import Countdown from '../Countdown.jsx'

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

// Lembar detail antrean (bottom sheet). Dibuka saat kartu mengambang diketuk.
function QueueDetailSheet({ entryId, info, onClose }) {
  const [name, setName] = useState('')
  const [nameStatus, setNameStatus] = useState('loading')
  const closeButtonRef = useRef(null)

  useEffect(() => {
    let ignore = false
    fetchQueueName(supabase, entryId)
      .then((value) => {
        if (ignore) return
        setName(value)
        setNameStatus('ready')
      })
      .catch(() => {
        if (ignore) return
        setNameStatus('error')
      })
    return () => {
      ignore = true
    }
  }, [entryId])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  if (typeof document === 'undefined') return null

  const meta = getQueueStatusMeta(info.status)
  const showConfirmCountdown =
    info.status === 'KONFIRMASI' && Boolean(info.confirmDeadlineAt)
  const showArriveCountdown =
    info.status === 'DIPANGGIL' && Boolean(info.arriveDeadlineAt)
  const countdownDeadline = showConfirmCountdown
    ? info.confirmDeadlineAt
    : showArriveCountdown
      ? info.arriveDeadlineAt
      : null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="queue-detail-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-brand-navy/45 backdrop-blur-[2px]"
      />

      <section className="relative z-10 max-h-[88vh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-brand-ink shadow-[0_-12px_40px_rgba(27,37,89,0.25)] sm:rounded-[28px]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-brand-muted uppercase">
              Salted
            </p>
            <h2
              id="queue-detail-title"
              className="mt-0.5 text-lg font-extrabold tracking-tight text-brand-navy"
            >
              Detail antrean
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup detail antrean"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-brand-navy transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-brand-muted uppercase">
            Atas nama
          </p>
          <p className="mt-0.5 text-base font-bold text-brand-ink">
            {nameStatus === 'loading' && (
              <span className="text-brand-muted">Memuat nama…</span>
            )}
            {nameStatus === 'ready' && (name || '—')}
            {nameStatus === 'error' && (
              <span className="text-brand-muted">Nama tidak tersedia</span>
            )}
          </p>
        </div>

        <div className="mt-4 rounded-2xl bg-brand-bg px-4 py-5 text-center">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.1em] uppercase"
            style={{ backgroundColor: `${meta.color}1F`, color: meta.color }}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: meta.color }}
            />
            {meta.label}
          </span>
          <p className="mt-3 text-xs font-medium text-brand-muted">
            Nomor antreanmu
          </p>
          <p className="mt-1 text-5xl font-extrabold tracking-tight text-brand-navy">
            #{info.displayNumber}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs font-medium text-brand-muted">Posisi</p>
            <p className="mt-1 text-lg font-bold text-brand-navy">
              {info.positionNumber > 0
                ? `Urutan ke-${info.positionNumber}`
                : '—'}
            </p>
            <p className="mt-0.5 text-xs text-brand-muted">
              {info.groupsInFront === 0
                ? 'Tidak ada antrean di depan'
                : `${info.groupsInFront} antrean di depan`}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs font-medium text-brand-muted">Estimasi</p>
            <p className="mt-1 text-lg font-bold text-brand-navy">
              {formatEstimateMinutes(info.estimateMinutes)}
            </p>
            <p className="mt-0.5 text-xs text-brand-muted">Perkiraan tunggu</p>
          </div>
        </div>

        {countdownDeadline && (
          <div
            className="mt-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
            style={{ backgroundColor: `${meta.color}14` }}
          >
            <span
              className="text-xs font-semibold"
              style={{ color: meta.color }}
            >
              {showConfirmCountdown
                ? 'Batas konfirmasi'
                : 'Batas kedatangan'}
            </span>
            <Countdown
              deadline={countdownDeadline}
              className="text-lg font-extrabold text-brand-navy"
            />
          </div>
        )}

        <button
          type="button"
          disabled
          aria-describedby="cancel-queue-note"
          className="mt-5 flex h-13 w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-[#E53935]/30 bg-[#E53935]/5 px-5 text-sm font-semibold text-[#E53935] opacity-60"
        >
          Batalkan antrean
        </button>
        <p
          id="cancel-queue-note"
          className="mt-2 text-center text-xs text-brand-muted"
        >
          Pembatalan antrean akan aktif pada pembaruan berikutnya.
        </p>
      </section>
    </div>,
    document.body,
  )
}

export default QueueDetailSheet
