// Aturan tampilan pop-up konfirmasi kedatangan pelanggan.

export function shouldShowArrivalPopup(info) {
  return info?.status === 'KONFIRMASI' && Boolean(info.confirmDeadlineAt)
}

// Pop-up meja siap muncul saat staf memanggil pelanggan (DIPANGGIL).
export function shouldShowTableReadyPopup(info) {
  return info?.status === 'DIPANGGIL' && Boolean(info.arriveDeadlineAt)
}

// Pesan singkat setelah antrean berakhir karena aksi pelanggan atau sistem.
export function getQueueEndedNotice(status) {
  if (status === 'DIBATALKAN_OTOMATIS') {
    return 'Waktu konfirmasi habis. Antrean dibatalkan otomatis.'
  }
  if (status === 'DIBATALKAN') return 'Antrean berhasil dibatalkan.'
  return ''
}

// Konten layar hasil untuk pembatalan manual dan otomatis.
export function getQueueEndedScreen(status) {
  if (status === 'DIBATALKAN') {
    return {
      title: 'Antrean dibatalkan',
      description:
        'Kamu membatalkan antrean ini. Nomor antrean tidak berlaku lagi.',
    }
  }
  if (status === 'DIBATALKAN_OTOMATIS') {
    return {
      title: 'Dibatalkan otomatis',
      description:
        'Waktu konfirmasi habis sebelum kamu mengonfirmasi kedatangan, jadi antrean dibatalkan otomatis.',
    }
  }
  if (status === 'DILEWATI') {
    return {
      title: 'Antrean dilewati',
      description:
        'Kamu tidak hadir saat dipanggil, sehingga antreanmu dilewati.',
    }
  }
  return null
}
