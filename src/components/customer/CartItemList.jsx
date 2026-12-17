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

// Daftar item keranjang pelanggan: nama, jumlah, dan catatan di bawah nama.
function CartItemList({ items = [] }) {
  if (!Array.isArray(items) || items.length === 0) return null

  return (
    <ul aria-label="Item keranjang" className="divide-y divide-slate-100">
      {items.map((line, index) => (
        <li
          key={line.menuItemId ?? `${line.name}-${index}`}
          data-cart-item={line.menuItemId}
          className="flex gap-3 py-3.5 first:pt-0 last:pb-0"
        >
          <CartThumbnail line={line} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-sm leading-snug font-bold text-brand-navy">
                {line.name}
              </h3>
              <span
                aria-label={`Jumlah ${line.quantity}`}
                className="shrink-0 rounded-lg bg-brand-bg px-2 py-0.5 text-xs font-bold text-brand-navy tabular-nums"
              >
                {line.quantity}×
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
          </div>
        </li>
      ))}
    </ul>
  )
}

export default CartItemList
