import { useNavigate } from 'react-router'
import { getQueueStatusMeta } from '../../lib/queueStatus.js'
import { formatEstimateMinutes } from '../../lib/summary.js'
import Countdown from '../Countdown.jsx'

// Kartu mengambang di atas navbar. Ketuk untuk membuka halaman status.
function QueueStatusCard({ entryId, queueState }) {
  const navigate = useNavigate()
  const { info, status, errorMessage, retry } = queueState

  if (!entryId || status === 'idle' || status === 'ended') return null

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
          onClick={retry}
          className="shrink-0 font-semibold underline underline-offset-4"
        >
          Coba lagi
        </button>
      </section>
    )
  }

  if (!info) return null

  if (info.status === 'DIPANGGIL') {
    return (
      <section
        aria-label="Status antrean"
        aria-live="polite"
        data-status="DIPANGGIL"
        className="rounded-2xl border border-[#43A047]/35 bg-[#F4FBF5] shadow-[0_12px_32px_rgba(27,37,89,0.14)]"
      >
        <button
          type="button"
          onClick={() => navigate('/r/salted/status')}
          aria-label={`Buka halaman status antrean nomor ${info.displayNumber}, status Meja siap`}
          className="block w-full cursor-pointer rounded-2xl px-4 py-3 text-left transition active:bg-[#43A047]/10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#43A047]"
        >
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#43A047]/15 px-2.5 py-1 text-[11px] font-semibold tracking-[0.1em] text-[#2E7D32] uppercase">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#43A047]"
              />
              Meja siap
            </span>
            <span className="shrink-0 text-2xl font-extrabold tracking-tight text-brand-navy">
              #{info.displayNumber}
            </span>
            <span className="min-w-0 text-xs font-medium text-brand-muted">
              · Tunjukkan layar ini ke pelayan
            </span>
          </span>
          {info.arriveDeadlineAt && (
            <span className="mt-1.5 block text-center text-xs font-medium text-brand-muted">
              Wajib tiba dalam{' '}
              <Countdown
                deadline={info.arriveDeadlineAt}
                className="font-bold text-brand-navy"
              />
            </span>
          )}
        </button>
      </section>
    )
  }

  const meta = getQueueStatusMeta(info.status)
  const showConfirmCountdown =
    info.status === 'KONFIRMASI' && Boolean(info.confirmDeadlineAt)

  return (
    <section
      aria-label="Status antrean"
      aria-live="polite"
      data-status={info.status}
      className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_32px_rgba(27,37,89,0.14)]"
      style={{ borderLeft: `4px solid ${meta.color}` }}
    >
      <button
        type="button"
        onClick={() => navigate('/r/salted/status')}
        aria-label={`Buka halaman status antrean nomor ${info.displayNumber}, status ${meta.label}`}
        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition active:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy"
      >
        <span className="min-w-0">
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

          {showConfirmCountdown && (
            <span
              className="mt-1.5 block truncate text-xs font-semibold"
              style={{ color: meta.color }}
            >
              Konfirmasi dalam{' '}
              <Countdown
                deadline={info.confirmDeadlineAt}
                className="font-bold"
              />
            </span>
          )}

          {!showConfirmCountdown && (
            <span className="mt-1.5 block truncate text-xs font-medium text-brand-muted">
              {info.groupsInFront === 0
                ? 'Urutan terdepan'
                : `${info.groupsInFront} antrean di depan`}{' '}
              · {formatEstimateMinutes(info.estimateMinutes)}
            </span>
          )}
        </span>
        <span className="shrink-0 text-2xl font-extrabold tracking-tight text-brand-navy">
          #{info.displayNumber}
        </span>
      </button>
    </section>
  )
}

export default QueueStatusCard
