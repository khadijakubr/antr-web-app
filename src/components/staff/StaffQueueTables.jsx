import { useEffect, useState } from 'react'
import Badge from '../Badge.jsx'
import Countdown from '../Countdown.jsx'
import StaffOrderCell from './StaffOrderCell.jsx'
import { formatWibTime } from '../../lib/format.js'
import {
  CALL_DISABLED_REASON,
  FINISH_DISABLED_REASON,
  SEAT_DISABLED_REASON,
  SKIP_WAITING_REASON,
  canCallCustomer,
  canFinishCustomer,
  canSeatCustomer,
  canSkipCustomer,
  shouldShowArriveCountdown,
} from '../../lib/staffDashboard.js'

function PhoneIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
    >
      <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </svg>
  )
}

function CallButton({ entry, onCall, callingId, busy }) {
  const canCall = canCallCustomer(entry.status)
  const pending = callingId === entry.id
  const disabled = !canCall || busy

  return (
    <button
      type="button"
      onClick={() => onCall?.(entry)}
      disabled={disabled}
      title={canCall ? 'Panggil pelanggan' : CALL_DISABLED_REASON}
      aria-label={
        canCall
          ? `Panggil ${entry.name}`
          : `Panggil ${entry.name} nonaktif. ${CALL_DISABLED_REASON}`
      }
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition ${
        canCall
          ? 'cursor-pointer bg-brand-navy text-white shadow-sm hover:bg-brand-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy'
          : 'cursor-not-allowed bg-slate-100 text-slate-400'
      } disabled:opacity-70`}
    >
      <PhoneIcon />
      {pending ? 'Memanggil…' : 'Panggil'}
    </button>
  )
}

function SeatButton({ entry, onSeat, seatingId, busy }) {
  const canSeat = canSeatCustomer(entry.status)
  const pending = seatingId === entry.id
  const disabled = !canSeat || busy

  return (
    <button
      type="button"
      onClick={() => onSeat?.(entry)}
      disabled={disabled}
      title={canSeat ? 'Tandai tamu sudah duduk' : SEAT_DISABLED_REASON}
      aria-label={
        canSeat
          ? `Tandai ${entry.name} sudah duduk`
          : `Sudah duduk ${entry.name} nonaktif. ${SEAT_DISABLED_REASON}`
      }
      className={`inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-[#26A69A] px-2.5 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-[#26A69A]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26A69A] disabled:cursor-not-allowed disabled:opacity-70`}
    >
      {pending ? 'Menyimpan…' : 'Sudah duduk'}
    </button>
  )
}

function FinishButton({ entry, onFinish, finishingId, busy }) {
  const canFinish = canFinishCustomer(entry.status)
  const pending = finishingId === entry.id
  const disabled = !canFinish || busy

  return (
    <button
      type="button"
      data-finish-entry={entry.id}
      onClick={() => onFinish?.(entry)}
      disabled={disabled}
      title={canFinish ? 'Tandai tamu selesai makan' : FINISH_DISABLED_REASON}
      aria-label={
        canFinish
          ? `Tandai ${entry.name} selesai makan`
          : `Selesai makan ${entry.name} nonaktif. ${FINISH_DISABLED_REASON}`
      }
      className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-brand-navy px-2.5 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-brand-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? 'Menyelesaikan…' : 'Selesai makan'}
    </button>
  )
}

function SkipButton({ entry, onSkip, skippingId, busy }) {
  const [now, setNow] = useState(() => Date.now())

  // Tick tiap detik agar tombol aktif sendiri saat tenggat lewat.
  useEffect(() => {
    if (entry.status !== 'DIPANGGIL' || !entry.arriveDeadlineAt) {
      return undefined
    }
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [entry.status, entry.arriveDeadlineAt])

  const canSkip = canSkipCustomer(entry, now)
  const pending = skippingId === entry.id
  const disabled = !canSkip || busy

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => onSkip?.(entry)}
        disabled={disabled}
        title={canSkip ? 'Lewati pelanggan yang tidak hadir' : SKIP_WAITING_REASON}
        aria-label={
          canSkip
            ? `Lewati ${entry.name}`
            : `Lewati ${entry.name} nonaktif. ${SKIP_WAITING_REASON}`
        }
        className={`inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition disabled:opacity-70 ${
          canSkip
            ? 'cursor-pointer bg-[#E53935] text-white shadow-sm hover:bg-[#E53935]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53935]'
            : 'cursor-not-allowed bg-slate-100 text-slate-400'
        }`}
      >
        {pending ? 'Melewati…' : 'Lewati pelanggan'}
      </button>
      {!canSkip && (
        <span className="max-w-[150px] text-[10px] leading-snug text-brand-muted">
          {SKIP_WAITING_REASON}
        </span>
      )}
    </div>
  )
}

function LoadingRows({ columns }) {
  return Array.from({ length: 3 }, (_, rowIndex) => (
    <tr key={rowIndex} className="border-t border-slate-100">
      {Array.from({ length: columns }, (_, cellIndex) => (
        <td key={cellIndex} className="px-3 py-4">
          <span
            className={`block h-4 animate-pulse rounded bg-slate-100 ${
              cellIndex === 1 ? 'w-28' : 'w-12'
            }`}
          />
        </td>
      ))}
    </tr>
  ))
}

function isActionElement(target) {
  return Boolean(target?.closest?.('button, a, input, select, textarea, label'))
}

function rowSelectionProps(entry, selectedEntryId, onSelectEntry) {
  const selected = selectedEntryId === entry.id

  return {
    'data-entry-row': entry.id,
    'data-selected': selected ? 'true' : 'false',
    tabIndex: 0,
    'aria-label': `Pilih pelanggan ${entry.name}`,
    onClick(event) {
      if (isActionElement(event.target)) return
      onSelectEntry?.(entry)
    },
    onKeyDown(event) {
      if (event.target !== event.currentTarget) return
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      onSelectEntry?.(entry)
    },
    className: `cursor-pointer border-t border-slate-100 transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy ${
      selected ? 'bg-[#EEF2FF]' : 'hover:bg-slate-50/60'
    }`,
  }
}

function StaffQueueTables({
  queueEntries = [],
  diningEntries = [],
  status,
  onCall,
  callingId = '',
  onSeat,
  seatingId = '',
  onFinish,
  finishingId = '',
  onSkip,
  skippingId = '',
  selectedEntryId = '',
  onSelectEntry,
}) {
  const busy = Boolean(callingId || seatingId || finishingId || skippingId)
  const loading = status === 'loading'
  const queueCount = loading ? '—' : queueEntries.length
  const diningCount = loading ? '—' : diningEntries.length

  return (
    <div className="space-y-5">
      <section
        aria-labelledby="staff-queue-title"
        className="overflow-hidden rounded-[22px] border border-slate-200/70 bg-white shadow-[0_8px_30px_rgba(27,37,89,0.05)]"
      >
        <header className="flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <h2
              id="staff-queue-title"
              className="text-base font-bold text-brand-navy"
            >
              Antrean
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Daftar tamu yang sedang menunggu giliran.
            </p>
          </div>
          <span className="rounded-full bg-brand-bg px-3 py-1 text-xs font-semibold text-brand-navy">
            {queueCount} antrean
          </span>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-slate-200/80 bg-slate-50/70 text-xs font-semibold tracking-[0.06em] text-brand-muted uppercase whitespace-nowrap">
                <th scope="col" className="px-1.5 py-3 first:pl-4">
                  No
                </th>
                <th scope="col" className="px-1.5 py-3">
                  Nama
                </th>
                <th scope="col" className="px-1.5 py-3">
                  Jumlah
                </th>
                <th scope="col" className="px-1.5 py-3">
                  Jam daftar
                </th>
                <th scope="col" className="px-1.5 py-3">
                  Status
                </th>
                <th scope="col" className="px-1.5 py-3">
                  Pesanan
                </th>
                <th scope="col" className="px-1.5 py-3 pr-2">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && <LoadingRows columns={7} />}

              {!loading && queueEntries.length === 0 && (
                <tr className="border-t border-slate-100">
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-brand-muted"
                  >
                    Belum ada antrean aktif hari ini.
                  </td>
                </tr>
              )}

              {!loading &&
                queueEntries.map((entry) => {
                  return (
                    <tr
                      key={entry.id}
                      {...rowSelectionProps(entry, selectedEntryId, onSelectEntry)}
                    >
                      <td className="px-1.5 py-3.5 pl-4 font-bold whitespace-nowrap text-brand-navy tabular-nums">
                        {entry.displayNumber}
                      </td>
                      <td className="max-w-[130px] px-1.5 py-3.5 font-semibold text-brand-ink">
                        <span className="block truncate">{entry.name}</span>
                      </td>
                      <td className="px-1.5 py-3.5 whitespace-nowrap text-brand-muted">
                        {entry.partySize} orang
                      </td>
                      <td className="px-1.5 py-3.5 whitespace-nowrap text-brand-muted tabular-nums">
                        {formatWibTime(entry.createdAt)}
                      </td>
                      <td className="px-1.5 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <Badge status={entry.status} />
                          {shouldShowArriveCountdown(entry) && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#43A047]">
                              Datang
                              <Countdown
                                deadline={entry.arriveDeadlineAt}
                                className="font-bold"
                              />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-1.5 py-3.5 align-top">
                        <StaffOrderCell order={entry.order} />
                      </td>
                      <td className="px-1.5 py-3.5 pr-2">
                        <div className="flex flex-col items-start gap-1.5">
                          <CallButton
                            entry={entry}
                            onCall={onCall}
                            callingId={callingId}
                            busy={busy}
                          />
                          {canSeatCustomer(entry.status) && (
                            <SeatButton
                              entry={entry}
                              onSeat={onSeat}
                              seatingId={seatingId}
                              busy={busy}
                            />
                          )}
                          {entry.status === 'DIPANGGIL' && (
                            <SkipButton
                              entry={entry}
                              onSkip={onSkip}
                              skippingId={skippingId}
                              busy={busy}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-labelledby="staff-dining-title"
        className="overflow-hidden rounded-[22px] border border-slate-200/70 bg-white shadow-[0_8px_30px_rgba(27,37,89,0.05)]"
      >
        <header className="flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <h2
              id="staff-dining-title"
              className="text-base font-bold text-brand-navy"
            >
              Sedang Makan
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Tamu yang sudah duduk dan sedang menikmati hidangan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge status="SEDANG_MAKAN" />
            <span className="rounded-full bg-brand-bg px-3 py-1 text-xs font-semibold text-brand-navy">
              {diningCount} tamu
            </span>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-slate-200/80 bg-slate-50/70 text-xs font-semibold tracking-[0.06em] text-brand-muted uppercase whitespace-nowrap">
                <th scope="col" className="px-2 py-3 first:pl-4">
                  No
                </th>
                <th scope="col" className="px-2 py-3">
                  Nama
                </th>
                <th scope="col" className="px-2 py-3">
                  Jumlah
                </th>
                <th scope="col" className="px-2 py-3">
                  Pesanan
                </th>
                <th scope="col" className="px-2 py-3 pr-4">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && <LoadingRows columns={5} />}

              {!loading && diningEntries.length === 0 && (
                <tr className="border-t border-slate-100">
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-sm text-brand-muted"
                  >
                    Belum ada tamu yang sedang makan.
                  </td>
                </tr>
              )}

              {!loading &&
                diningEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    {...rowSelectionProps(entry, selectedEntryId, onSelectEntry)}
                  >
                    <td className="px-2 py-3.5 pl-4 font-bold whitespace-nowrap text-brand-navy tabular-nums">
                      {entry.displayNumber}
                    </td>
                    <td className="max-w-[180px] px-2 py-3.5 font-semibold text-brand-ink">
                      <span className="block truncate">{entry.name}</span>
                    </td>
                    <td className="px-2 py-3.5 whitespace-nowrap text-brand-muted">
                      {entry.partySize} orang
                    </td>
                    <td className="px-2 py-3.5 align-top">
                      <StaffOrderCell order={entry.order} />
                    </td>
                    <td className="px-2 py-3.5 pr-4">
                      <FinishButton
                        entry={entry}
                        onFinish={onFinish}
                        finishingId={finishingId}
                        busy={busy}
                      />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default StaffQueueTables
