import {
  MAX_ITEM_QUANTITY,
  MIN_ITEM_QUANTITY,
  cartLineTotal,
} from '../../lib/cart.js'
import { formatRupiahSpaced } from '../../lib/menu.js'

const ICON_PROPS = {
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.7',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'h-5 w-5',
}

function PastryIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M4.2 15.5c1.3-4.8 4.4-7.8 7.8-7.8s6.5 3 7.8 7.8" />
      <path d="M4.2 15.5c-.4 1.5.4 2.8 1.8 3.1 1.2.3 2.1-.2 2.8-1.3.8 1.1 1.9 1.6 3.2 1.6s2.4-.5 3.2-1.6c.7 1.1 1.6 1.6 2.8 1.3 1.4-.3 2.2-1.6 1.8-3.1" />
      <path d="M9.2 10.2c1-.5 2.8-.5 3.8 0M8.4 13.1c1.2.5 2.4.6 3.6.2M15 10.6c-.8-.3-1.8-.3-2.4-.1" />
    </svg>
  )
}

function DessertIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M7 11.5h10l-1.3 7a2 2 0 0 1-2 1.7h-3.4a2 2 0 0 1-2-1.7L7 11.5Z" />
      <path d="M6 11.5c0-1.7 1.3-3 3-3h6c1.7 0 3 1.3 3 3" />
      <path d="M12 8.5V6" />
      <path d="M12 4.2c.9 0 1.4.7 1.4 1.5 0 .5-.6 1.3-1.4 2.2-.8-.9-1.4-1.7-1.4-2.2 0-.8.5-1.5 1.4-1.5Z" />
    </svg>
  )
}

function DrinkIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M6.5 8.5h10l-1 10.2a1.5 1.5 0 0 1-1.5 1.3h-5a1.5 1.5 0 0 1-1.5-1.3l-1-10.2Z" />
      <path d="M5.8 8.5h11.4" />
      <path d="M13.5 8.5 15.4 4" />
      <path d="M9.5 12.5h5" />
    </svg>
  )
}

function CartThumbnail({ line }) {
  const Icon =
    line.category === 'dessert'
      ? DessertIcon
      : line.category === 'minuman'
        ? DrinkIcon
        : PastryIcon

  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F2F7] text-brand-navy"
    >
      <Icon />
    </span>
  )
}

// Daftar item keranjang pelanggan: nama, jumlah, catatan, dan harga baris.
// Mode `editable` menampilkan tombol ubah jumlah dan hapus.
function CartItemList({
  items = [],
  editable = false,
  onQuantityChange,
  onRemove,
}) {
  if (!Array.isArray(items) || items.length === 0) return null

  return (
    <ul aria-label="Item keranjang" className="divide-y divide-slate-100">
      {items.map((line, index) => (
        <li
          key={`${line.menuItemId ?? line.name}-${index}`}
          data-cart-item={line.menuItemId}
          className="py-3.5 first:pt-0 last:pb-0"
        >
          <div className="flex items-center gap-3">
            <CartThumbnail line={line} />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 text-sm leading-snug">
                  <span className="font-medium text-brand-muted">
                    {line.quantity}x
                  </span>
                  <span className="font-bold text-brand-navy">
                    {line.name}
                  </span>
                </h3>
                <span className="shrink-0 text-sm font-bold whitespace-nowrap text-brand-navy tabular-nums">
                  {formatRupiahSpaced(cartLineTotal(line))}
                </span>
              </div>
              {line.note && (
                <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 text-xs leading-relaxed text-brand-muted">
                  <span className="text-[10px] font-bold tracking-[0.08em] text-slate-400 uppercase">
                    Catatan
                  </span>
                  <span className="font-medium text-brand-ink">
                    {line.note}
                  </span>
                </p>
              )}
            </div>
          </div>

          {editable && (
            <div className="mt-3 flex items-center justify-between gap-2 pl-13">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onQuantityChange?.(index, -1)}
                  disabled={line.quantity <= MIN_ITEM_QUANTITY}
                  aria-label={`Kurangi jumlah ${line.name}`}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-base font-bold text-brand-navy transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
                >
                  −
                </button>
                <span
                  aria-label={`Jumlah ${line.quantity}`}
                  className="min-w-8 rounded-lg bg-brand-bg px-2 py-1 text-center text-xs font-bold text-brand-navy tabular-nums"
                >
                  {line.quantity}×
                </span>
                <button
                  type="button"
                  onClick={() => onQuantityChange?.(index, 1)}
                  disabled={line.quantity >= MAX_ITEM_QUANTITY}
                  aria-label={`Tambah jumlah ${line.name}`}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-base font-bold text-brand-navy transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => onRemove?.(index)}
                aria-label={`Hapus ${line.name}`}
                className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-bold text-[#E53935] transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E53935]"
              >
                Hapus
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

export default CartItemList
