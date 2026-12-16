// Aturan tampilan pop-up konfirmasi kedatangan pelanggan.

export function shouldShowArrivalPopup(info) {
  return info?.status === 'KONFIRMASI' && Boolean(info.confirmDeadlineAt)
}
