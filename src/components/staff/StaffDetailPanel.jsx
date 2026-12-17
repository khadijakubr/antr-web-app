import Badge from '../Badge.jsx'
import { formatRupiah } from '../../lib/menu.js'

function PeopleSearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-8 w-8"
    >
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19v-1.2A3.8 3.8 0 0 1 6.8 14h4.4A3.8 3.8 0 0 1 15 17.8V19" />
      <circle cx="17" cy="11" r="2.8" />
      <path d="M19.5 19l2 2" />
    </svg>
  )
}

function DetailRow({ label, children, valueClassName = '' }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold tracking-[0.08em] text-brand-muted uppercase">
        {label}
      </dt>
      <dd className={`mt-1 text-sm font-semibold text-brand-ink ${valueClassName}`}>
        {children}
      </dd>
    </div>
  )
}

// Panel kanan dashboard staf: detail pelanggan yang dipilih dari tabel.
function StaffDetailPanel({ entry }) {
  const orderItems = Array.isArray(entry?.order?.items)
    ? entry.order.items
    : []

  return (
    <aside
      aria-label="Detail pelanggan"
      className="hidden w-[280px] shrink-0 xl:block"
    >
      <div className="h-full min-h-[560px] rounded-[22px] border border-slate-200/70 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
        {entry ? (
          <div data-detail-panel>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.12em] text-brand-muted uppercase">
                Detail Pelanggan
              </p>
              <h2 className="mt-1 truncate text-xl font-extrabold tracking-tight text-brand-navy">
                {entry.displayNumber}
              </h2>
            </div>

            <dl className="mt-5 space-y-4 border-t border-slate-100 pt-4">
              <DetailRow label="Nama">{entry.name}</DetailRow>
              <DetailRow label="Jumlah orang">
                {entry.partySize} orang
              </DetailRow>
              <DetailRow label="Nomor ponsel" valueClassName="tabular-nums">
                {entry.phone || '—'}
              </DetailRow>
              <DetailRow label="Status">
                <Badge status={entry.status} />
              </DetailRow>
            </dl>

            <section
              aria-labelledby="detail-order-title"
              className="mt-5 border-t border-slate-100 pt-4"
            >
              <h3
                id="detail-order-title"
                className="text-[11px] font-semibold tracking-[0.08em] text-brand-muted uppercase"
              >
                Isi Pesanan
              </h3>
              {orderItems.length === 0 ? (
                <p className="mt-2 rounded-xl bg-slate-50 px-3 py-3 text-xs leading-relaxed text-brand-muted">
                  Belum ada pesanan
                </p>
              ) : (
                <>
                  <ul
                    aria-label="Isi pesanan pelanggan"
                    data-detail-order
                    className="mt-3 space-y-2.5"
                  >
                    {orderItems.map((item, index) => (
                      <li
                        key={`${item.menuItemId || item.name}-${index}`}
                        className="rounded-xl bg-slate-50 px-3 py-2.5"
                      >
                        <p className="text-sm leading-snug font-bold text-brand-navy">
                          <span className="font-medium text-brand-muted">
                            {item.qty}×
                          </span>{' '}
                          {item.name}
                        </p>
                        {item.note && (
                          <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs leading-relaxed text-brand-muted">
                            <span className="text-[10px] font-bold tracking-[0.08em] text-slate-400 uppercase">
                              Catatan
                            </span>
                            <span className="font-medium text-brand-ink">
                              {item.note}
                            </span>
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-xs font-semibold text-brand-muted">
                      Total
                    </span>
                    <strong
                      data-detail-total
                      className="text-lg font-extrabold tracking-tight text-brand-navy tabular-nums"
                    >
                      {formatRupiah(entry.order?.total ?? 0)}
                    </strong>
                  </div>
                  <p className="mt-2 flex justify-end">
                    <span className="rounded-full bg-brand-bg px-2.5 py-1 text-[11px] font-bold text-brand-navy">
                      Bayar di kasir
                    </span>
                  </p>
                </>
              )}
            </section>
          </div>
        ) : (
          <div className="flex h-full min-h-[520px] flex-col items-center justify-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-brand-navy">
              <PeopleSearchIcon />
            </span>
            <h2 className="mt-5 text-lg font-bold text-brand-navy">
              Detail Pelanggan
            </h2>
            <p className="mt-2 max-w-[220px] text-sm leading-relaxed text-brand-muted">
              Pilih pelanggan untuk melihat detail
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}

export default StaffDetailPanel
