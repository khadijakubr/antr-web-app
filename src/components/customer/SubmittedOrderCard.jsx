import { Link } from 'react-router'
import { formatRupiah } from '../../lib/menu.js'

// Kartu pesanan read-only setelah dikirim ke server.
function SubmittedOrderCard({ order }) {
  const items = Array.isArray(order?.items) ? order.items : []

  return (
    <section
      aria-labelledby="submitted-order-title"
      data-submitted-order
      className="mt-5 rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.12em] text-brand-muted uppercase">
            Status pesanan
          </p>
          <h2
            id="submitted-order-title"
            className="mt-1 text-base font-bold text-brand-navy"
          >
            Pesananmu
          </h2>
        </div>
        <span
          data-order-status
          className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700"
        >
          Terkirim
        </span>
      </header>

      <ul
        aria-label="Item pesanan terkirim"
        className="mt-4 divide-y divide-slate-100"
      >
        {items.map((item, index) => (
          <li
            key={`${item.menuItemId || item.name}-${index}`}
            className="py-3.5 first:pt-0 last:pb-0"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 text-sm leading-snug font-bold text-brand-navy">
                {`${item.qty}× ${item.name}`}
              </h3>
              <span className="shrink-0 text-sm font-bold text-brand-ink tabular-nums">
                {formatRupiah(item.priceSnapshot * item.qty)}
              </span>
            </div>
            {item.note && (
              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 rounded-xl bg-amber-50/70 px-2.5 py-1.5 text-xs leading-relaxed text-brand-ink">
                <span className="text-[10px] font-bold tracking-[0.08em] text-brand-muted uppercase">
                  Catatan
                </span>
                <span className="font-medium">{item.note}</span>
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-brand-muted">
            Total harga
          </span>
          <strong
            data-submitted-total
            className="text-xl font-extrabold tracking-tight text-brand-navy tabular-nums"
          >
            {formatRupiah(order?.total ?? 0)}
          </strong>
        </div>
        <p className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-brand-muted">
            Pembayaran
          </span>
          <span className="rounded-full bg-brand-bg px-3 py-1 text-xs font-bold text-brand-navy">
            Bayar di kasir
          </span>
        </p>
      </div>

      <Link
        to="/r/salted/menu"
        data-back-to-menu
        className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-brand-navy px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(27,37,89,0.2)] transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
      >
        Kembali ke Menu
      </Link>
    </section>
  )
}

export default SubmittedOrderCard
