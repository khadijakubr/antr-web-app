import { useEffect, useState } from 'react'
import { getQueueStatusMeta } from '../../lib/queueStatus.js'
import { lockBodyScroll } from '../../lib/scrollLock.js'
import Countdown from '../Countdown.jsx'
import CancelQueueDialog from './CancelQueueDialog.jsx'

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
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  )
}

// Pop-up global saat antrean masuk status KONFIRMASI.
function ArrivalConfirmPopup({
  info,
  onConfirm = () => {},
  onCancel = () => {},
}) {
  const [dismissed, setDismissed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (dismissed) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !showCancelDialog) setDismissed(true)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dismissed, showCancelDialog])

  useEffect(() => {
    if (dismissed) return undefined
    return lockBodyScroll()
  }, [dismissed])

  async function handleConfirm() {
    if (submitting) return
    setSubmitting(true)
    setErrorMessage('')
    try {
      await onConfirm()
    } catch (error) {
      setErrorMessage(error?.message || 'Gagal mengonfirmasi kedatangan')
      setSubmitting(false)
    }
  }

  if (dismissed) return null

  const meta = getQueueStatusMeta(info.status)

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-brand-navy/45 px-4 py-6">
        <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="arrival-confirm-title"
        className="max-h-[90vh] w-full max-w-[390px] overflow-y-auto rounded-[28px] bg-white p-5 text-brand-ink shadow-[0_24px_60px_rgba(27,37,89,0.3)]"
      >
        <div className="flex items-start justify-between gap-3">
          <span aria-hidden="true" className="h-9 w-9 shrink-0" />
          <h2
            id="arrival-confirm-title"
            className="mt-1 flex-1 text-center text-2xl leading-tight font-extrabold tracking-tight text-brand-navy"
          >
            Giliran hampir tiba!
          </h2>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Tutup pop-up konfirmasi"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-brand-navy transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
          >
            <CloseIcon />
          </button>
        </div>

        <p className="mt-3 text-center text-sm leading-relaxed text-brand-muted">
          Antreanmu sudah dekat, konfirmasi kehadiranmu sebelum waktu habis.
        </p>

        <div className="mt-5 rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4">
          <div className="flex items-center justify-between gap-3">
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
            <span className="text-xs font-semibold text-brand-muted">
              #{info.displayNumber}
            </span>
          </div>

          <div className="mt-3 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-navy shadow-sm">
              <BellIcon />
            </span>
            <div>
              <p className="text-xs leading-relaxed text-brand-muted">
                Konfirmasi bahwa kamu akan datang.
              </p>
              <p className="mt-1 text-base font-bold text-brand-navy">
                Konfirmasi dalam{' '}
                <Countdown
                  deadline={info.confirmDeadlineAt}
                  className="font-extrabold"
                />
              </p>
            </div>
          </div>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-center text-xs font-medium text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            aria-busy={submitting}
            autoFocus
            className="flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-brand-navy px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(27,37,89,0.2)] transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? 'Mengonfirmasi…' : 'Konfirmasi Kedatangan'}
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMessage('')
              setShowCancelDialog(true)
            }}
            disabled={submitting}
            className="flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-[#E53935] px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(229,57,53,0.2)] transition hover:bg-[#d32f2f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53935] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Batalkan antrean
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] font-medium leading-relaxed text-brand-muted">
          Tanpa konfirmasi, antrean akan dibatalkan otomatis.
        </p>
        </section>
      </div>

      {showCancelDialog && (
        <CancelQueueDialog
          displayNumber={info.displayNumber}
          onClose={() => setShowCancelDialog(false)}
          onConfirm={onCancel}
        />
      )}
    </>
  )
}

export default ArrivalConfirmPopup
