import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clearQueueEntryId,
  fetchQueueInfo,
  subscribeToQueueEntry,
} from '../../lib/queue.js'
import {
  getQueueStatusMeta,
  isTerminalQueueStatus,
} from '../../lib/queueStatus.js'
import { supabase } from '../../lib/supabase.js'
import { formatEstimateMinutes } from '../../lib/summary.js'
import Countdown from '../Countdown.jsx'
import QueueDetailSheet from './QueueDetailSheet.jsx'

// Kartu mengambang di atas navbar. Tampil hanya bila ada antrean tersimpan.
function QueueStatusCard({ entryId, onEnded = () => {} }) {
  const [info, setInfo] = useState(null)
  const [status, setStatus] = useState(entryId ? 'loading' : 'idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [sheetOpen, setSheetOpen] = useState(false)
  const onEndedRef = useRef(onEnded)
  const closeSheet = useCallback(() => setSheetOpen(false), [])

  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  useEffect(() => {
    if (!entryId) return undefined
    let ignore = false
    let inFlight = false
    let pending = false

    async function load() {
      if (inFlight) {
        pending = true
        return
      }
      inFlight = true
      try {
        const data = await fetchQueueInfo(supabase, entryId)
        if (ignore) return

        if (isTerminalQueueStatus(data.status)) {
          clearQueueEntryId()
          setStatus('ended')
          onEndedRef.current()
          return
        }

        setErrorMessage('')
        setInfo(data)
        setStatus('ready')
      } catch (error) {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat antrean')
        setStatus('error')
      } finally {
        inFlight = false
        if (pending && !ignore) {
          pending = false
          load()
        }
      }
    }

    load()
    // Setiap UPDATE pada baris antrean ini memicu muat ulang get_queue_info
    // agar posisi, estimasi, dan status ikut segar tanpa refresh.
    const unsubscribe = subscribeToQueueEntry(supabase, entryId, load)

    return () => {
      ignore = true
      unsubscribe()
    }
  }, [entryId, reloadKey])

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

  if (!info) return null

  const meta = getQueueStatusMeta(info.status)
  const showConfirmCountdown =
    info.status === 'KONFIRMASI' && Boolean(info.confirmDeadlineAt)
  const showArriveCountdown =
    info.status === 'DIPANGGIL' && Boolean(info.arriveDeadlineAt)

  return (
    <>
      <section
        aria-label="Status antrean"
        aria-live="polite"
        data-status={info.status}
        className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_32px_rgba(27,37,89,0.14)]"
        style={{ borderLeft: `4px solid ${meta.color}` }}
      >
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          aria-label={`Lihat detail antrean nomor ${info.displayNumber}, status ${meta.label}`}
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

            {showArriveCountdown && (
              <span
                className="mt-1.5 block truncate text-xs font-semibold"
                style={{ color: meta.color }}
              >
                Datang dalam{' '}
                <Countdown
                  deadline={info.arriveDeadlineAt}
                  className="font-bold"
                />
              </span>
            )}

            {!showConfirmCountdown && !showArriveCountdown && (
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

      {sheetOpen && (
        <QueueDetailSheet
          entryId={entryId}
          info={info}
          onClose={closeSheet}
        />
      )}
    </>
  )
}

export default QueueStatusCard
