// Bentuk data ringkasan antrean dari RPC get_queue_summary().
export function normalizeQueueSummary(data) {
  const row = Array.isArray(data) ? data[0] : data
  if (!row) return null

  return {
    totalActive: Number(row.total_active ?? 0),
    estimateMinutes: Number(row.estimate_minutes ?? 0),
    activeTables: Number(row.active_tables ?? 0),
    dineInMinutes: Number(row.dine_in_minutes ?? 0),
    nearTurnMinutes: Number(row.near_turn_minutes ?? 0),
  }
}

// Ambil ringkasan landing dari server. Klien bisa diisi supabase atau stub saat uji.
export async function fetchQueueSummary(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }

  const { data, error } = await client.rpc('get_queue_summary')
  if (error) {
    throw new Error(error.message || 'Gagal memuat ringkasan antrean')
  }
  return normalizeQueueSummary(data)
}

// Estimasi menit ditampilkan seperti durasi "40:00" agar sesuai desain.
export function formatEstimateMinutes(minutes) {
  const value = Number(minutes)
  if (!Number.isFinite(value) || value < 0) return '0:00'
  return `${Math.trunc(value)}:00`
}
