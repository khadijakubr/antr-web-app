import Badge from '../Badge.jsx'
import { formatDiningDuration } from '../../lib/format.js'

function LoadingRows() {
  return Array.from({ length: 3 }, (_, rowIndex) => (
    <tr key={rowIndex} className="border-t border-slate-100" data-history-loading>
      {Array.from({ length: 5 }, (_, cellIndex) => (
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

// Tabel hasil antrean (selesai, dilewati, dibatalkan) di halaman Riwayat.
function StaffHistoryTable({ entries = [], status }) {
  const loading = status === 'loading'
  const count = loading ? '—' : entries.length

  return (
    <section
      aria-labelledby="staff-history-title"
      data-history-table
      className="overflow-hidden rounded-[22px] border border-slate-200/70 bg-white shadow-[0_8px_30px_rgba(27,37,89,0.05)]"
    >
      <header className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2
            id="staff-history-title"
            className="text-base font-bold text-brand-navy"
          >
            Riwayat Antrean
          </h2>
          <p className="mt-0.5 text-xs text-brand-muted">
            Tamu yang sudah selesai, dilewati, atau dibatalkan.
          </p>
        </div>
        <span className="rounded-full bg-brand-bg px-3 py-1 text-xs font-semibold text-brand-navy">
          {count} tamu
        </span>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-slate-200/80 bg-slate-50/70 text-xs font-semibold tracking-[0.06em] text-brand-muted uppercase whitespace-nowrap">
              <th scope="col" className="px-2 py-3 pl-4">
                No
              </th>
              <th scope="col" className="px-2 py-3">
                Nama
              </th>
              <th scope="col" className="px-2 py-3">
                Jumlah
              </th>
              <th scope="col" className="px-2 py-3">
                Durasi Makan
              </th>
              <th scope="col" className="px-2 py-3 pr-4">
                Hasil
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && <LoadingRows />}

            {!loading && entries.length === 0 && (
              <tr className="border-t border-slate-100">
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-sm text-brand-muted"
                >
                  Belum ada riwayat antrean.
                </td>
              </tr>
            )}

            {!loading &&
              entries.map((entry) => (
                <tr
                  key={entry.id}
                  data-history-row={entry.id}
                  className="border-t border-slate-100"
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
                  <td
                    data-history-duration={entry.id}
                    className="px-2 py-3.5 whitespace-nowrap text-brand-ink tabular-nums"
                  >
                    {formatDiningDuration(entry.diningDurationSeconds)}
                  </td>
                  <td className="px-2 py-3.5 pr-4 whitespace-nowrap">
                    <Badge status={entry.status} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default StaffHistoryTable
