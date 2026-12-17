import { formatRupiah } from '../../lib/menu.js'

// Ringkasan keranjang: total harga dan info pembayaran di kasir.
function CartSummary({ total = 0 }) {
  return (
    <section
      aria-label="Ringkasan pembayaran"
      className="mt-4 rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-brand-muted">
          Total harga
        </span>
        <strong
          data-cart-total
          className="text-xl font-extrabold tracking-tight text-brand-navy tabular-nums"
        >
          {formatRupiah(total)}
        </strong>
      </div>
      <p className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="text-xs font-semibold text-brand-muted">
          Pembayaran
        </span>
        <span className="rounded-full bg-brand-bg px-3 py-1 text-xs font-bold text-brand-navy">
          Bayar di kasir
        </span>
      </p>
    </section>
  )
}

export default CartSummary
