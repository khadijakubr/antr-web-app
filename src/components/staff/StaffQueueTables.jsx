import { formatWibTime } from '../../lib/format.js'
import { getQueueStatusMeta } from '../../lib/queueStatus.js'

const STAFF_STATUS_LABELS = {
  DIPANGGIL: 'Dipanggil',
}

function getStatusLabel(status) {
  return STAFF_STATUS_LABELS[status] ?? getQueueStatusMeta(status).label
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

function StaffQueueTables({ queueEntries = [], diningEntries = [], status }) {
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
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold tracking-[0.08em] text-brand-muted uppercase">
                <th scope="col" className="px-3 py-3 first:pl-5">
                  No
                </th>
                <th scope="col" className="px-3 py-3">
                  Nama
                </th>
                <th scope="col" className="px-3 py-3">
                  Jumlah
                </th>
                <th scope="col" className="px-3 py-3">
                  Jam daftar
                </th>
                <th scope="col" className="px-3 py-3">
                  Status
                </th>
                <th scope="col" className="px-3 py-3">
                  Pesanan
                </th>
                <th scope="col" className="px-3 py-3 pr-5">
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
                  const meta = getQueueStatusMeta(entry.status)
                  return (
                    <tr
                      key={entry.id}
                      className="border-t border-slate-100 transition hover:bg-slate-50/60"
                    >
                      <td className="px-3 py-3.5 pl-5 font-bold whitespace-nowrap text-brand-navy tabular-nums">
                        {entry.displayNumber}
                      </td>
                      <td className="max-w-[160px] px-3 py-3.5 font-semibold text-brand-ink">
                        <span className="block truncate">{entry.name}</span>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-brand-muted">
                        {entry.partySize} orang
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-brand-muted tabular-nums">
                        {formatWibTime(entry.createdAt)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                          style={{
                            backgroundColor: `${meta.color}1F`,
                            color: meta.color,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          {getStatusLabel(entry.status)}
                        </span>
                      </td>
                      <td
                        className="px-3 py-3.5 text-brand-muted"
                        title="Kolom pesanan belum tersedia"
                      >
                        —
                      </td>
                      <td
                        className="px-3 py-3.5 pr-5 text-brand-muted"
                        title="Aksi akan tersedia pada story berikutnya"
                      >
                        —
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
          <span className="rounded-full bg-[#26A69A]/12 px-3 py-1 text-xs font-semibold text-[#1B7F76]">
            {diningCount} sedang makan
          </span>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold tracking-[0.08em] text-brand-muted uppercase">
                <th scope="col" className="px-3 py-3 first:pl-5">
                  No
                </th>
                <th scope="col" className="px-3 py-3">
                  Nama
                </th>
                <th scope="col" className="px-3 py-3">
                  Jumlah
                </th>
                <th scope="col" className="px-3 py-3">
                  Pesanan
                </th>
                <th scope="col" className="px-3 py-3 pr-5">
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
                    className="border-t border-slate-100 transition hover:bg-slate-50/60"
                  >
                    <td className="px-3 py-3.5 pl-5 font-bold whitespace-nowrap text-brand-navy tabular-nums">
                      {entry.displayNumber}
                    </td>
                    <td className="max-w-[180px] px-3 py-3.5 font-semibold text-brand-ink">
                      <span className="block truncate">{entry.name}</span>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-brand-muted">
                      {entry.partySize} orang
                    </td>
                    <td
                      className="px-3 py-3.5 text-brand-muted"
                      title="Kolom pesanan belum tersedia"
                    >
                      —
                    </td>
                    <td
                      className="px-3 py-3.5 pr-5 text-brand-muted"
                      title="Aksi akan tersedia pada story berikutnya"
                    >
                      —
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
