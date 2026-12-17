import {
  MAX_ITEM_QUANTITY,
  MIN_ITEM_QUANTITY,
  cartLineTotal,
} from '../../lib/cart.js'
import { formatRupiah } from '../../lib/menu.js'

const THUMBNAIL_STYLES = {
  pastry: 'from-amber-100 to-orange-50 text-amber-800',
  dessert: 'from-rose-100 to-pink-50 text-rose-800',
  minuman: 'from-sky-100 to-cyan-50 text-sky-800',
}

function CartThumbnail({ line }) {
  if (line.imageUrl) {
    return (
      <img
        src={line.imageUrl}
        alt=""
        className="h-12 w-12 shrink-0 rounded-xl object-cover"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg font-extrabold ${
        THUMBNAIL_STYLES[line.category] ??
        'from-slate-100 to-slate-50 text-brand-navy'
      }`}
    >
      {line.name.charAt(0).toUpperCase()}
    </div>
  )
}

// Daftar item keranjang pelanggan: nama, jumlah, catatan, ubah jumlah, dan hapus.
function CartItemList({ items = [], onQuantityChange, onRemove }) {
  if (!Array.isArray(items) || items.length === 0) return null

  return (
    <ul aria-label="Item keranjang" className="divide-y divide-slate-100">
      {items.map((line, index) => (
        <li
          key={`${line.menuItemId ?? line.name}-${index}`}
          data-cart-item={line.menuItemId}
          className="flex gap-3 py-3.5 first:pt-0 last:pb-0"
        >
          <CartThumbnail line={line} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 text-sm leading-snug font-bold text-brand-navy">
                {line.name}
              </h3>
              <span className="shrink-0 text-sm font-bold text-brand-ink tabular-nums">
                {formatRupiah(cartLineTotal(line))}
              </span>
            </div>
            {line.note && (
              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 rounded-xl bg-amber-50/70 px-2.5 py-1.5 text-xs leading-relaxed text-brand-ink">
                <span className="text-[10px] font-bold tracking-[0.08em] text-brand-muted uppercase">
                  Catatan
                </span>
                <span className="font-medium">{line.note}</span>
              </p>
            )}
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onQuantityChange?.(index, -1)}
                  disabled={line.quantity <= MIN_ITEM_QUANTITY}
                  aria-label={`Kurangi jumlah ${line.name}`}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-base font-bold text-brand-navy transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
                >
                  −
                </button>
                <span
                  aria-label={`Jumlah ${line.quantity}`}
                  className="min-w-9 rounded-lg bg-brand-bg px-2 py-1 text-center text-xs font-bold text-brand-navy tabular-nums"
                >
                  {line.quantity}×
                </span>
                <button
                  type="button"
                  onClick={() => onQuantityChange?.(index, 1)}
                  disabled={line.quantity >= MAX_ITEM_QUANTITY}
                  aria-label={`Tambah jumlah ${line.name}`}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-base font-bold text-brand-navy transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => onRemove?.(index)}
                aria-label={`Hapus ${line.name}`}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xl px-3 text-xs font-bold text-[#E53935] transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53935]"
              >
                Hapus
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default CartItemList
