import { formatRupiah } from '../../lib/menu.js'

// Kolom Pesanan di dashboard staf: daftar item, catatan, dan total.
function StaffOrderCell({ order }) {
  const items = Array.isArray(order?.items) ? order.items : []
  if (items.length === 0) {
    return <span className="text-brand-muted">—</span>
  }

  return (
    <div className="min-w-[150px] space-y-1.5" data-staff-order>
      <ul className="space-y-1">
        {items.map((item, index) => (
          <li key={`${item.menuItemId || item.name}-${index}`}>
            <p className="text-xs leading-snug font-semibold whitespace-nowrap text-brand-ink">
              {`${item.qty}× ${item.name}`}
            </p>
            {item.note && (
              <p className="text-[11px] leading-snug text-brand-muted">
                Catatan: {item.note}
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs font-bold whitespace-nowrap text-brand-navy tabular-nums">
        Total {formatRupiah(order.total)}
      </p>
    </div>
  )
}

export default StaffOrderCell
