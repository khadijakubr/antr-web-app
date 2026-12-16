// Warna status mengikuti palet AGENTS.md; dipakai semua layar pelanggan.
export const QUEUE_STATUS_META = {
  MENUNGGU: { label: 'Menunggu', color: '#78909C' },
  KONFIRMASI: { label: 'Konfirmasi', color: '#F5A623' },
  TERKONFIRMASI: { label: 'Terkonfirmasi', color: '#4A90D9' },
  DIPANGGIL: { label: 'Meja siap', color: '#43A047' },
  SEDANG_MAKAN: { label: 'Sedang Makan', color: '#26A69A' },
  SELESAI: { label: 'Selesai', color: '#455A64' },
  DIBATALKAN: { label: 'Dibatalkan', color: '#E53935' },
  DIBATALKAN_OTOMATIS: { label: 'Dibatalkan Otomatis', color: '#E53935' },
  DILEWATI: { label: 'Dilewati', color: '#9E9E9E' },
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

export function getQueueStatusMeta(status) {
  const meta = QUEUE_STATUS_META[status]
  if (meta) return meta
  return { label: status || 'Status antrean', color: FALLBACK_COLOR }
}
