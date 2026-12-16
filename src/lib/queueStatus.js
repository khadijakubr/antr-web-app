// Warna status mengikuti palet AGENTS.md; dipakai semua layar pelanggan.
export const QUEUE_STATUS_META = {
  MENUNGGU: { label: 'Menunggu', staffLabel: 'Menunggu', color: '#78909C' },
  KONFIRMASI: { label: 'Konfirmasi', staffLabel: 'Konfirmasi', color: '#F5A623' },
  TERKONFIRMASI: { label: 'Terkonfirmasi', staffLabel: 'Terkonfirmasi', color: '#4A90D9' },
  DIPANGGIL: { label: 'Meja siap', staffLabel: 'Dipanggil', color: '#43A047' },
  SEDANG_MAKAN: { label: 'Sedang Makan', staffLabel: 'Sedang Makan', color: '#26A69A' },
  SELESAI: { label: 'Selesai', staffLabel: 'Selesai', color: '#455A64' },
  DIBATALKAN: { label: 'Dibatalkan', staffLabel: 'Dibatalkan', color: '#E53935' },
  DIBATALKAN_OTOMATIS: { label: 'Dibatalkan Otomatis', staffLabel: 'Dibatalkan Otomatis', color: '#E53935' },
  DILEWATI: { label: 'Dilewati', staffLabel: 'Dilewati', color: '#9E9E9E' },
}

const FALLBACK_COLOR = '#78909C'

// Antrean berakhir: kartu mengambang & dock tidak ditampilkan lagi.
export const TERMINAL_QUEUE_STATUSES = [
  'SELESAI',
  'DIBATALKAN',
  'DIBATALKAN_OTOMATIS',
  'DILEWATI',
]

export function isTerminalQueueStatus(status) {
  return TERMINAL_QUEUE_STATUSES.includes(status)
}

// Pelanggan hanya boleh membatalkan antrean sebelum konfirmasi kedatangan.
// Server tetap memeriksa ulang aturan ini di RPC cancel_queue.
export function canCustomerCancelQueue(status) {
  return status === 'MENUNGGU' || status === 'KONFIRMASI'
}

export function getQueueStatusMeta(status) {
  const meta = QUEUE_STATUS_META[status]
  if (meta) return { label: meta.label, color: meta.color }
  return { label: status || 'Status antrean', color: FALLBACK_COLOR }
}

// Metadata untuk layar staf: label DIPANGGIL memakai istilah "Dipanggil".
export function getStaffQueueStatusMeta(status) {
  const meta = QUEUE_STATUS_META[status]
  if (meta) {
    return { label: meta.staffLabel ?? meta.label, color: meta.color }
  }
  return { label: status || 'Status antrean', color: FALLBACK_COLOR }
}
