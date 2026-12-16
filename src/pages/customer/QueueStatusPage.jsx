import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import Countdown from '../../components/Countdown.jsx'
import CancelQueueDialog from '../../components/customer/CancelQueueDialog.jsx'
import { useQueueStatus } from '../../hooks/useQueueStatus.js'
import {
  cancelQueue,
  fetchQueueGuest,
  readQueueEntryId,
} from '../../lib/queue.js'
import { getQueueEndedScreen } from '../../lib/arrival.js'
import {
  canCustomerCancelQueue,
  getQueueStatusMeta,
} from '../../lib/queueStatus.js'
import { supabase } from '../../lib/supabase.js'

function BackIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  )
}

function UserIcon() {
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
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  )
}

function PeopleIcon() {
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
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19v-1.2A3.8 3.8 0 0 1 6.8 14h4.4A3.8 3.8 0 0 1 15 17.8V19" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.6" />
      <path d="M18 14.2a3.8 3.8 0 0 1 3 3.6V19" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function CupIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <path d="M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V9Z" />
      <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M4 21h13" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 text-brand-muted"
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  )
}

function CancelIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="h-4 w-4"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function PageHeader() {
  return (
    <header className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
      <Link
        to="/r/salted/menu"
        aria-label="Kembali ke menu"
        className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-brand-navy transition hover:bg-slate-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
      >
        <BackIcon />
      </Link>
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200/80 text-brand-navy"
      >
        <UserIcon />
      </span>
    </header>
  )
}

function EmptyState() {
  return (
    <section className="mt-8 rounded-[22px] border border-slate-200/70 bg-white p-6 text-center shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
      <p className="text-lg font-bold text-brand-navy">
        Belum ada antrean tersimpan
      </p>
      <p className="mt-2 text-sm leading-relaxed text-brand-muted">
        Daftar dulu dari halaman utama agar nomor antrean muncul di sini.
      </p>
      <Link
        to="/r/salted"
        className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white"
      >
        Kembali ke beranda
      </Link>
    </section>
  )
}

function EndedState({ endedStatus }) {
  const screen = getQueueEndedScreen(endedStatus)
  return (
    <section className="mt-8 rounded-[22px] border border-slate-200/70 bg-white p-6 text-center shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
      <p className="text-lg font-bold text-brand-navy">
        {screen?.title ?? 'Antrean sudah berakhir'}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-brand-muted">
        {screen?.description ??
          'Terima kasih sudah menunggu di Salted. Kamu bisa daftar lagi kapan saja.'}
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <Link
          to="/r/salted"
          className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white"
        >
          {screen ? 'Daftar Ulang' : 'Daftar antrean baru'}
        </Link>
        <Link
          to="/r/salted/menu"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 px-5 text-sm font-semibold text-brand-navy"
        >
          Lihat menu
        </Link>
      </div>
    </section>
  )
}

function LoadingState() {
  return (
    <div aria-label="Memuat status antrean" className="space-y-4">
      <div className="h-56 animate-pulse rounded-[22px] border border-slate-200/70 bg-white" />
      <div className="h-40 animate-pulse rounded-[22px] border border-slate-200/70 bg-white" />
      <div className="h-20 animate-pulse rounded-[22px] border border-slate-200/70 bg-white" />
    </div>
  )
}

function QueueStatusPage() {
  const location = useLocation()
  const [entryId] = useState(() => readQueueEntryId())
  const { info, status, endedStatus, errorMessage, retry, refresh } =
    useQueueStatus(entryId)
  const routeEndedStatus = location.state?.endedStatus ?? null
  const resultStatus = endedStatus ?? routeEndedStatus
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [guest, setGuest] = useState({
    status: entryId ? 'loading' : 'idle',
    name: '',
    partySize: 0,
  })

  async function handleCancelQueue() {
    if (!entryId) throw new Error('ID antrean tidak ditemukan')
    await cancelQueue(supabase, entryId)
    setShowCancelDialog(false)
    refresh()
  }

  useEffect(() => {
    if (!entryId) return undefined
    let ignore = false

    fetchQueueGuest(supabase, entryId)
      .then((data) => {
        if (ignore) return
        setGuest({ status: 'ready', ...data })
      })
      .catch(() => {
        if (ignore) return
        setGuest({ status: 'error', name: '', partySize: 0 })
      })

    return () => {
      ignore = true
    }
  }, [entryId])

  const meta = info ? getQueueStatusMeta(info.status) : null
  const showConfirmCountdown =
    info?.status === 'KONFIRMASI' && Boolean(info.confirmDeadlineAt)
  const showArriveCountdown =
    info?.status === 'DIPANGGIL' && Boolean(info.arriveDeadlineAt)

  return (
    <main className="min-h-screen bg-brand-bg text-brand-ink">
      <div className="mx-auto min-h-screen w-full max-w-[430px]">
        <PageHeader />

        <h1 className="sr-only">Status antrean</h1>

        <div className="px-5 pt-8 pb-10">
          {status === 'idle' && !routeEndedStatus && <EmptyState />}
          {(status === 'ended' || (status === 'idle' && routeEndedStatus)) && (
            <EndedState endedStatus={resultStatus} />
          )}
          {status === 'loading' && <LoadingState />}

          {status === 'error' && (
            <section className="rounded-[22px] border border-red-100 bg-red-50 p-5 text-sm text-red-700">
              <p role="alert">{errorMessage}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={retry}
                  className="font-semibold underline underline-offset-4"
                >
                  Coba lagi
                </button>
                <Link
                  to="/r/salted/menu"
                  className="font-semibold underline underline-offset-4"
                >
                  Kembali ke menu
                </Link>
              </div>
            </section>
          )}

          {status === 'ready' && info && meta && (
            <>
              <section className="rounded-[22px] border border-slate-200/70 bg-white px-5 py-6 text-center shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-brand-muted uppercase">
                  Nomor antrean kamu
                </p>
                <p className="mt-2 text-[44px] leading-none font-extrabold tracking-tight text-brand-navy">
                  {info.displayNumber}
                </p>
                <p
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold"
                  style={{ color: meta.color }}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  {meta.label}
                </p>

                <div className="mx-auto mt-4 h-px w-[78%] bg-slate-200/80" />

                <p className="mt-4 inline-flex items-center gap-2 text-sm text-brand-muted">
                  <PeopleIcon />
                  <span>
                    {guest.status === 'loading' && 'Memuat data tamu…'}
                    {guest.status === 'ready' &&
                      `${guest.name} · ${guest.partySize} orang`}
                    {guest.status === 'error' && 'Data tamu tidak tersedia'}
                  </span>
                </p>
              </section>

              <section className="mt-4 rounded-[22px] border border-slate-200/70 bg-white px-5 py-5 shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 shrink-0 text-brand-navy">
                    <ClockIcon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-brand-muted">
                          Estimasi Waktu Tunggu
                        </p>
                        <p className="mt-0.5 text-base font-bold text-brand-navy">
                          Estimasi: {info.estimateMinutes} menit
                        </p>
                      </div>
                      <p className="shrink-0 pt-4 text-xs font-semibold text-brand-navy">
                        {info.groupsInFront === 0
                          ? 'Tidak ada di depan'
                          : `${info.groupsInFront} di depan`}
                      </p>
                    </div>

                    <div className="mt-3 rounded-2xl bg-brand-bg px-4 py-3 text-center text-xs leading-relaxed text-brand-muted">
                      {showConfirmCountdown ? (
                        <p>
                          Konfirmasi dalam{' '}
                          <Countdown
                            deadline={info.confirmDeadlineAt}
                            className="font-bold text-brand-navy"
                          />{' '}
                          sebelum antrean dibatalkan otomatis.
                        </p>
                      ) : showArriveCountdown ? (
                        <p>
                          Datang dalam{' '}
                          <Countdown
                            deadline={info.arriveDeadlineAt}
                            className="font-bold text-brand-navy"
                          />{' '}
                          — segera temui staf kami.
                        </p>
                      ) : (
                        <p>Kami akan memberitahumu saat giliranmu hampir tiba.</p>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <Link
                to="/r/salted/menu"
                className="mt-4 flex items-center gap-3 rounded-[22px] border border-slate-200/70 bg-white px-4 py-4 shadow-[0_8px_30px_rgba(27,37,89,0.05)] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-navy text-white">
                  <CupIcon />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-brand-navy">
                    Sambil menunggu, intip menu yuk!
                  </span>
                  <span className="mt-0.5 block text-xs text-brand-muted">
                    Pesan lebih awal biar langsung disiapkan.
                  </span>
                </span>
                <ChevronRightIcon />
              </Link>

              {canCustomerCancelQueue(info.status) && (
                <button
                  type="button"
                  onClick={() => setShowCancelDialog(true)}
                  className="mt-5 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 text-sm font-semibold text-[#E53935] transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53935]"
                >
                  <CancelIcon />
                  Batalkan Antrean
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {showCancelDialog && status === 'ready' && info && (
        <CancelQueueDialog
          displayNumber={info.displayNumber}
          onClose={() => setShowCancelDialog(false)}
          onConfirm={handleCancelQueue}
        />
      )}
    </main>
  )
}

export default QueueStatusPage
