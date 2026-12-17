import { useEffect, useState } from 'react'
import { lockBodyScroll } from '../../lib/scrollLock.js'

// Dialog konfirmasi aksi destruktif: lewati pelanggan yang tidak hadir.
function SkipCustomerDialog({
  entry,
  onClose = () => {},
  onConfirm = () => {},
}) {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const displayNumber = entry?.displayNumber ?? ''
  const name = entry?.name ?? ''
  const title =
    displayNumber || name
      ? `Lewati ${displayNumber}${displayNumber && name ? ' · ' : ''}${name}?`
      : 'Lewati pelanggan ini?'

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [submitting, onClose])

  useEffect(() => lockBodyScroll(), [])

  async function handleConfirm() {
    if (submitting) return
    setSubmitting(true)
    setErrorMessage('')
    try {
      await onConfirm()
    } catch (error) {
      setErrorMessage(error?.message || 'Gagal melewati pelanggan')
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/55 px-4 py-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="skip-customer-title"
        className="w-full max-w-[360px] rounded-[24px] bg-white p-5 text-brand-ink shadow-[0_24px_60px_rgba(27,37,89,0.32)]"
      >
        <h2
          id="skip-customer-title"
          className="text-xl font-extrabold tracking-tight text-brand-navy"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-brand-muted">
          Tamu ini akan ditandai dilewati karena tidak hadir saat dipanggil.
        </p>

        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            aria-busy={submitting}
            className="flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-[#E53935] px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(229,57,53,0.2)] transition hover:bg-[#d32f2f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53935] disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? 'Melewati…' : 'Ya, lewati'}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            autoFocus
            className="flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-brand-navy transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-not-allowed disabled:opacity-60"
          >
            Batal
          </button>
        </div>
      </section>
    </div>
  )
}

export default SkipCustomerDialog
