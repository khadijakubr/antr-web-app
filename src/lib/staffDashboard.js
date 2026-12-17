import { formatQueueDisplay } from './format.js'
import { normalizeQueueSummary } from './summary.js'

export const ACTIVE_QUEUE_STATUSES = [
  'MENUNGGU',
  'KONFIRMASI',
  'TERKONFIRMASI',
  'DIPANGGIL',
]

const DASHBOARD_STATUSES = [...ACTIVE_QUEUE_STATUSES, 'SEDANG_MAKAN']

// Status akhir yang tampil di halaman Riwayat staf.
export const HISTORY_QUEUE_STATUSES = [
  'SELESAI',
  'DILEWATI',
  'DIBATALKAN',
  'DIBATALKAN_OTOMATIS',
]

export const CALL_DISABLED_REASON = 'Menunggu konfirmasi kedatangan'
export const SEAT_DISABLED_REASON = 'Hanya untuk tamu yang sudah dipanggil'
export const SKIP_WAITING_REASON = 'Aktif setelah hitung mundur selesai'
export const FINISH_DISABLED_REASON = 'Hanya untuk tamu yang sedang makan'

// Panggil hanya boleh untuk tamu yang sudah konfirmasi kedatangan.
export function canCallCustomer(status) {
  return status === 'TERKONFIRMASI'
}

// Tandai sudah duduk hanya untuk tamu yang sedang dipanggil.
export function canSeatCustomer(status) {
  return status === 'DIPANGGIL'
}

// Selesai makan hanya untuk tamu berstatus SEDANG_MAKAN.
export function canFinishCustomer(status) {
  return status === 'SEDANG_MAKAN'
}

// Lewati hanya boleh untuk DIPANGGIL setelah arrive_deadline_at lewat.
export function canSkipCustomer(entry, now = Date.now()) {
  if (entry?.status !== 'DIPANGGIL' || !entry?.arriveDeadlineAt) return false
  const deadline = new Date(entry.arriveDeadlineAt).getTime()
  if (Number.isNaN(deadline)) return false
  return now >= deadline
}

// Tanggal hari ini menurut WIB (UTC+7) dalam format YYYY-MM-DD.
// Dipakai untuk menyaring antrean yang tampil di dashboard staf.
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

// Bentuk pesanan satu antrean untuk dashboard staf.
export function normalizeStaffOrder(orderRow) {
  const order = Array.isArray(orderRow) ? orderRow[0] : orderRow
  const rawItems = Array.isArray(order?.order_items) ? order.order_items : []

  return {
    note: order?.note ?? '',
    total: Number(order?.total ?? 0),
    items: rawItems.map((item) => {
      const menu = Array.isArray(item.menu_items)
        ? item.menu_items[0]
        : item.menu_items
      return {
        menuItemId: item.menu_item_id ?? '',
        name: menu?.name ?? '',
        qty: Number(item.qty ?? 0),
        note: item.note ?? '',
        priceSnapshot: Number(item.price_snapshot ?? 0),
      }
    }),
  }
}

// Total porsi seluruh item dalam satu pesanan.
export function orderItemCount(order) {
  const items = Array.isArray(order?.items) ? order.items : []
  return items.reduce((total, item) => {
    const qty = Number(item?.qty)
    if (!Number.isFinite(qty) || qty <= 0) return total
    return total + Math.trunc(qty)
  }, 0)
}

function normalizeDurationSeconds(value) {
  if (value === null || value === undefined || value === '') return null
  const seconds = Number(value)
  if (!Number.isFinite(seconds) || seconds < 0) return null
  return Math.trunc(seconds)
}

// Cadangan bila kolom generated dining_duration_seconds belum tersedia.
function computeDiningDurationSeconds(seatedAt, finishedAt) {
  if (!seatedAt || !finishedAt) return null
  const seated = Date.parse(seatedAt)
  const finished = Date.parse(finishedAt)
  if (!Number.isFinite(seated) || !Number.isFinite(finished)) return null
  return Math.max(0, Math.floor((finished - seated) / 1000))
}

// Bentuk satu baris antrean untuk tabel staf.
export function normalizeStaffEntry(row) {
  return {
    id: row.id,
    queueNumber: Number(row.queue_number ?? 0),
    displayNumber: formatQueueDisplay(row.queue_number),
    name: row.name ?? '',
    phone: row.phone ?? '',
    partySize: Number(row.party_size ?? 0),
    status: row.status ?? '',
    createdAt: row.created_at ?? null,
    seatedAt: row.seated_at ?? null,
    calledAt: row.called_at ?? null,
    arriveDeadlineAt: row.arrive_deadline_at ?? null,
    finishedAt: row.finished_at ?? null,
    diningDurationSeconds:
      normalizeDurationSeconds(row.dining_duration_seconds) ??
      computeDiningDurationSeconds(row.seated_at, row.finished_at),
    order: normalizeStaffOrder(row.orders),
  }
}

// Hitung mundur kedatangan hanya relevan setelah tamu dipanggil.
export function shouldShowArriveCountdown(entry) {
  return entry?.status === 'DIPANGGIL' && Boolean(entry.arriveDeadlineAt)
}

// Pisahkan baris hari ini menjadi tabel antrean aktif dan tabel sedang makan.
export function splitStaffEntries(entries = []) {
  const queueEntries = entries
    .filter((entry) => ACTIVE_QUEUE_STATUSES.includes(entry.status))
    .sort((a, b) => a.queueNumber - b.queueNumber)

  const diningEntries = entries
    .filter((entry) => entry.status === 'SEDANG_MAKAN')
    .sort((a, b) => a.queueNumber - b.queueNumber)

  return { queueEntries, diningEntries }
}

// Ambil seluruh data dashboard staf: ringkasan, antrean aktif, dan sedang makan.
export async function fetchStaffDashboard(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }

  const { data, error } = await client.rpc('get_queue_summary')
  if (error) {
    throw new Error(error.message || 'Gagal memuat ringkasan antrean')
  }

  const row = Array.isArray(data) ? data[0] : data
  let entries = []

  if (row?.restaurant_id) {
    const { data: rows, error: entriesError } = await client
      .from('queue_entries')
      .select(
        'id, queue_number, name, phone, party_size, status, created_at, seated_at, called_at, arrive_deadline_at, orders(note, total, order_items(qty, note, price_snapshot, menu_items(name)))',
      )
      .eq('restaurant_id', row.restaurant_id)
      .eq('queue_date', getJakartaDateString())
      .in('status', DASHBOARD_STATUSES)
      .order('queue_number', { ascending: true })

    if (entriesError) {
      throw new Error(entriesError.message || 'Gagal memuat daftar antrean')
    }
    entries = (rows ?? []).map(normalizeStaffEntry)
  }

  const { queueEntries, diningEntries } = splitStaffEntries(entries)

  return {
    restaurantId: row?.restaurant_id ?? null,
    overview: normalizeStaffOverview(data, diningEntries.length),
    queueEntries,
    diningEntries,
  }
}

// Ringkasan saja; dipakai tes/komponen yang tidak butuh daftar baris.
export async function fetchStaffOverview(client) {
  const { overview } = await fetchStaffDashboard(client)
  return overview
}

// Ambil riwayat antrean yang sudah berakhir untuk restoran staf.
export async function fetchStaffHistory(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }

  const { data, error } = await client.rpc('get_queue_summary')
  if (error) {
    throw new Error(error.message || 'Gagal memuat ringkasan antrean')
  }

  const row = Array.isArray(data) ? data[0] : data
  if (!row?.restaurant_id) return []

  const { data: rows, error: entriesError } = await client
    .from('queue_entries')
    .select(
      'id, queue_number, name, phone, party_size, status, created_at, seated_at, finished_at, end_reason',
    )
    .eq('restaurant_id', row.restaurant_id)
    .in('status', HISTORY_QUEUE_STATUSES)
    .order('created_at', { ascending: false })

  if (entriesError) {
    throw new Error(entriesError.message || 'Gagal memuat riwayat antrean')
  }
  return sortStaffHistory((rows ?? []).map(normalizeStaffEntry))
}

function historyTimestamp(entry) {
  const value = entry?.finishedAt ?? entry?.createdAt
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : 0
}

// Riwayat terbaru di atas: waktu hasil (atau waktu daftar bila belum selesai).
export function sortStaffHistory(entries = []) {
  const list = Array.isArray(entries) ? [...entries] : []
  return list.sort((a, b) => {
    const timeDiff = historyTimestamp(b) - historyTimestamp(a)
    if (timeDiff !== 0) return timeDiff
    const numberA = Number(a?.queueNumber)
    const numberB = Number(b?.queueNumber)
    const safeA = Number.isFinite(numberA) ? numberA : 0
    const safeB = Number.isFinite(numberB) ? numberB : 0
    return safeB - safeA
  })
}

// Panggil tamu yang sudah TERKONFIRMASI; server memulai tenggat kedatangan.
export async function callCustomer(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client.rpc('call_customer', {
    p_queue_entry_id: entryId,
  })
  if (error) {
    throw new Error(error.message || 'Gagal memanggil pelanggan')
  }
  if (!data) throw new Error('Server tidak mengembalikan data antrean')
  return normalizeStaffEntry(data)
}

// Tandai tamu sudah duduk; server mengubah status dan mencatat seated_at.
export async function seatCustomer(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client.rpc('seat_customer', {
    p_queue_entry_id: entryId,
  })
  if (error) {
    throw new Error(error.message || 'Gagal menandai tamu sudah duduk')
  }
  if (!data) throw new Error('Server tidak mengembalikan data antrean')
  return normalizeStaffEntry(data)
}

// Tandai tamu selesai makan; server mengubah status ke SELESAI dan mengisi finished_at.
export async function finishCustomer(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client.rpc('finish_customer', {
    p_queue_entry_id: entryId,
  })
  if (error) {
    throw new Error(error.message || 'Gagal menandai selesai makan')
  }
  if (!data) throw new Error('Server tidak mengembalikan data antrean')
  return normalizeStaffEntry(data)
}

// Lewati tamu yang tidak hadir setelah tenggat; server menolak jika belum lewat.
export async function skipCustomer(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client.rpc('skip_customer', {
    p_queue_entry_id: entryId,
  })
  if (error) {
    throw new Error(error.message || 'Gagal melewati pelanggan')
  }
  return data ?? 'Pelanggan dilewati'
}

let staffHistoryChannelSequence = 0

// Berlangganan perubahan antrean untuk halaman Riwayat staf.
export function subscribeToStaffHistory(client, onChange) {
  if (!client) return () => {}

  staffHistoryChannelSequence += 1
  const channel = client
    .channel(`staff-history-${staffHistoryChannelSequence}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'queue_entries',
      },
      () => onChange(),
    )
    .subscribe()

  return () => {
    client.removeChannel(channel)
  }
}

let staffQueueChannelSequence = 0

// Berlangganan perubahan tabel antrean untuk dashboard staf.
// Semua perubahan memicu muat ulang data agar nomor, status, dan tabel konsisten.
export function subscribeToStaffQueue(client, onChange) {
  if (!client) return () => {}

  staffQueueChannelSequence += 1
  const channel = client
    .channel(`staff-queue-${staffQueueChannelSequence}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'queue_entries',
      },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'orders',
      },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'order_items',
      },
      () => onChange(),
    )
    .subscribe()

  return () => {
    client.removeChannel(channel)
  }
}
