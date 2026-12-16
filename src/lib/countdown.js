// Hitung sisa waktu dari timestamp tenggat server. Tidak menyimpan state.
export function getRemainingMs(deadline, now = Date.now()) {
  if (!deadline) return 0
  const end = new Date(deadline).getTime()
  if (Number.isNaN(end)) return 0
  return Math.max(0, end - now)
}

// Format milidetik menjadi mm:ss (dibulatkan ke atas agar 00:00 = benar-benar habis).
export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
