import { useEffect } from 'react'
import { lockBodyScroll } from '../../lib/scrollLock.js'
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

// Pop-up global saat meja siap (status DIPANGGIL). Isi sengaja ringkas:
// judul, nomor antrean, satu instruksi, dan hitung mundur dari server.
function TableReadyPopup({ info, onClose = () => {} }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  useEffect(() => lockBodyScroll(), [])

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-brand-navy/45 px-4 py-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="table-ready-title"
        className="relative w-full max-w-[360px] rounded-[28px] bg-white px-6 pt-9 pb-6 text-center text-brand-ink shadow-[0_24px_60px_rgba(27,37,89,0.3)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pop-up meja siap"
          className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-brand-navy transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
        >
          <CloseIcon />
        </button>

        <h2
          id="table-ready-title"
          className="text-2xl leading-tight font-extrabold tracking-tight text-[#2E7D32]"
        >
          Meja Siap!
        </h2>

        <p className="mt-3 text-[64px] leading-none font-extrabold tracking-tight text-brand-navy">
          #{info.displayNumber}
        </p>

        <p className="mt-4 text-base leading-snug font-semibold text-brand-navy">
          Tunjukkan layar ini ke pelayan
        </p>

        <div className="mt-5 rounded-2xl bg-[#43A047]/10 px-4 py-3">
          <p className="text-xs font-medium text-brand-muted">
            Wajib tiba dalam
          </p>
          <Countdown
            deadline={info.arriveDeadlineAt}
            className="mt-1 block text-3xl font-extrabold text-[#2E7D32]"
          />
        </div>
      </section>
    </div>
  )
}

export default TableReadyPopup
