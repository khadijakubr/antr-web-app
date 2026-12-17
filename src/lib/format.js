export function formatDateTime(value) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(value))
}

export function formatTime(value = new Date()) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(value))
}

// Jam WIB (UTC+7) format 24 jam "HH:MM" untuk topbar staf.
export function formatWibTime(value = new Date()) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--:--'
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000)
  const hours = String(wib.getUTCHours()).padStart(2, '0')
  const minutes = String(wib.getUTCMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

// Nomor antrean tampilan staf: A-101, A-102, dst.
export function formatQueueDisplay(queueNumber) {
  const value = Number(queueNumber)
  if (!Number.isFinite(value) || value <= 0) return '—'
  return `A-${100 + Math.trunc(value)}`
}

// Durasi makan dari detik menjadi teks singkat bahasa Indonesia.
export function formatDiningDuration(value) {
  if (value === null || value === undefined || value === '') return '—'
  const totalSeconds = Number(value)
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '—'

  const seconds = Math.floor(totalSeconds)
  if (seconds < 60) return `${seconds} detik`

  const totalMinutes = Math.floor(seconds / 60)
  if (totalMinutes < 60) return `${totalMinutes} menit`

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes > 0 ? `${hours} jam ${minutes} menit` : `${hours} jam`
}
