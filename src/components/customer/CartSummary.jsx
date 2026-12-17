import { formatRupiahSpaced } from '../../lib/menu.js'

// Ringkasan di bagian bawah kartu Rincian Menu.
function CartSummary({ total = 0 }) {
  return (
    <section
      aria-label="Ringkasan pembayaran"
      className="mt-4 border-t border-slate-100 pt-4"
    >
      <div className="flex items-end justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-base leading-tight font-bold text-brand-navy">
            Total
          </p>
          <p className="mt-1.5 text-[9px] font-semibold tracking-[0.03em] whitespace-nowrap text-brand-muted uppercase">
            Termasuk pajak resto 10%
          </p>
        </div>
        <strong
          data-cart-total
          className="shrink-0 text-2xl leading-none font-extrabold tracking-tight text-brand-navy tabular-nums"
        >
          {formatRupiahSpaced(total)}
        </strong>
      </div>
      <p className="mt-2 flex justify-end">
        <span className="rounded-full bg-brand-bg px-2.5 py-1 text-[11px] font-bold text-brand-navy">
          Bayar di kasir
        </span>
      </p>
    </section>
  )
}

export default CartSummary
