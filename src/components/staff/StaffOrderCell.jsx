import { orderItemCount } from '../../lib/staffDashboard.js'

// Kolom Pesanan di dashboard staf: jumlah total item pesanan pelanggan.
function StaffOrderCell({ order }) {
  const count = orderItemCount(order)
  if (count === 0) {
    return <span className="text-brand-muted">—</span>
  }

  return (
    <span
      data-staff-order-count={count}
      className="text-xs font-semibold whitespace-nowrap text-brand-navy tabular-nums"
    >
      {count} item
    </span>
  )
}

export default StaffOrderCell
