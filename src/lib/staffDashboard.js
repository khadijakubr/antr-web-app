import { normalizeQueueSummary } from './summary.js'

// Tanggal hari ini menurut WIB (UTC+7) dalam format YYYY-MM-DD.
// Dipakai untuk menyaring antrean yang sedang makan pada hari yang sama.
export function getJakartaDateString(now = new Date()) {
  const date = new Date(now)
  if (Number.isNaN(date.getTime())) return ''
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000)
  const year = wib.getUTCFullYear()
  const month = String(wib.getUTCMonth() + 1).padStart(2, '0')
  const day = String(wib.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Bentuk ringkasan dashboard staf dari RPC get_queue_summary() + jumlah SEDANG_MAKAN.
export function normalizeStaffOverview(summaryData, diningCount = 0) {
  const summary = normalizeQueueSummary(summaryData)
  return {
    totalActive: summary?.totalActive ?? 0,
    estimateMinutes: summary?.estimateMinutes ?? 0,
    diningCount: Number(diningCount ?? 0),
  }
}

// Ambil ringkasan dashboard: antrean aktif, estimasi tunggu, dan jumlah sedang makan.
export async function fetchStaffOverview(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }

  const { data, error } = await client.rpc('get_queue_summary')
  if (error) {
    throw new Error(error.message || 'Gagal memuat ringkasan antrean')
  }

  const row = Array.isArray(data) ? data[0] : data
  let diningCount = 0

  if (row?.restaurant_id) {
    const { count, error: countError } = await client
      .from('queue_entries')
      .select('id', { count: 'exact', head: true })
      .eq('restaurant_id', row.restaurant_id)
      .eq('queue_date', getJakartaDateString())
      .eq('status', 'SEDANG_MAKAN')

    if (countError) {
      throw new Error(countError.message || 'Gagal memuat jumlah sedang makan')
    }
    diningCount = Number(count ?? 0)
  }

  return normalizeStaffOverview(data, diningCount)
}
