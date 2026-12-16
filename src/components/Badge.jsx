import { getStaffQueueStatusMeta } from '../lib/queueStatus.js'

// Badge status antrean dengan warna tetap per status (palet AGENTS.md).
function Badge({ status, label, className = '' }) {
  const meta = getStaffQueueStatusMeta(status)

  return (
    <span
      data-status={status}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${className}`}
      style={{
        backgroundColor: `${meta.color}1F`,
        borderColor: `${meta.color}33`,
        color: meta.color,
      }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {label ?? meta.label}
    </span>
  )
}

export default Badge
