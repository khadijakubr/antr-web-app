// Aturan tampilan pop-up konfirmasi kedatangan pelanggan.

export function shouldShowArrivalPopup(info) {
  return info?.status === 'KONFIRMASI' && Boolean(info.confirmDeadlineAt)
}

// Pesan singkat setelah antrean berakhir karena aksi pelanggan atau sistem.
export function getQueueEndedNotice(status) {
  if (status === 'DIBATALKAN_OTOMATIS') {
    return 'Waktu konfirmasi habis. Antrean dibatalkan otomatis.'
  }
  if (status === 'DIBATALKAN') return 'Antrean berhasil dibatalkan.'
  return ''
}
