import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ACTIVE_QUEUE_STATUSES,
  CALL_DISABLED_REASON,
  HISTORY_QUEUE_STATUSES,
  SEAT_DISABLED_REASON,
  SKIP_WAITING_REASON,
  callCustomer,
  canCallCustomer,
  canFinishCustomer,
  canSeatCustomer,
  canSkipCustomer,
  fetchStaffDashboard,
  fetchStaffHistory,
  fetchStaffOverview,
  finishCustomer,
  getJakartaDateString,
  normalizeStaffEntry,
  normalizeStaffOverview,
  orderItemCount,
  seatCustomer,
  shouldShowArriveCountdown,
  skipCustomer,
  sortStaffHistory,
  splitStaffEntries,
  subscribeToStaffHistory,
  subscribeToStaffQueue,
} from '../src/lib/staffDashboard.js'

function clientWith({ summary, rows = [], rpcError = null, rowsError = null }) {
  const calls = []
  const filters = []
  let ordering = null
  return {
    calls,
    filters,
    get ordering() {
      return ordering
    },
    async rpc(name) {
      calls.push(name)
      return { data: summary, error: rpcError }
    },
    from(table) {
      calls.push(`from:${table}`)
      const builder = {
        select(columns) {
          calls.push(`select:${columns}`)
          return builder
        },
        eq(column, value) {
          filters.push(['eq', column, value])
          return builder
        },
        in(column, values) {
          filters.push(['in', column, values])
          return builder
        },
        order(column, options) {
          ordering = { column, options }
          return builder
        },
        then(resolve) {
          resolve({ data: rows, error: rowsError })
        },
      }
      return builder
    },
  }
}

test('getJakartaDateString memakai tanggal WIB (UTC+7)', () => {
  assert.equal(
    getJakartaDateString('2026-12-16T17:05:00.000Z'),
    '2026-12-17',
  )
  assert.equal(
    getJakartaDateString('2026-12-16T05:45:00.000Z'),
    '2026-12-16',
  )
  assert.equal(getJakartaDateString('bukan-tanggal'), '')
})

test('normalizeStaffOverview mengambil antrean aktif, estimasi, dan sedang makan', () => {
  assert.deepEqual(
    normalizeStaffOverview({ total_active: 5, estimate_minutes: 45 }, 2),
    { totalActive: 5, estimateMinutes: 45, diningCount: 2 },
  )
  assert.deepEqual(normalizeStaffOverview(null, null), {
    totalActive: 0,
    estimateMinutes: 0,
    diningCount: 0,
  })
})

test('normalizeStaffEntry memetakan kolom baris antrean', () => {
  assert.deepEqual(
    normalizeStaffEntry({
      id: 'entry-1',
      queue_number: 3,
      name: 'Raka',
      phone: '081234567890',
      party_size: 4,
      status: 'MENUNGGU',
      created_at: '2026-12-16T05:45:00.000Z',
      seated_at: null,
      called_at: null,
      arrive_deadline_at: null,
    }),
    {
      id: 'entry-1',
      queueNumber: 3,
      displayNumber: 'A-103',
      name: 'Raka',
      phone: '081234567890',
      partySize: 4,
      status: 'MENUNGGU',
      createdAt: '2026-12-16T05:45:00.000Z',
      seatedAt: null,
      calledAt: null,
      arriveDeadlineAt: null,
      finishedAt: null,
      diningDurationSeconds: null,
      order: { note: '', total: 0, items: [] },
    },
  )
})

test('normalizeStaffEntry memetakan finished_at dan durasi makan dari database', () => {
  const entry = normalizeStaffEntry({
    id: 'entry-2',
    queue_number: 7,
    name: 'Bima',
    phone: '081234567890',
    party_size: 2,
    status: 'SELESAI',
    created_at: '2026-12-17T04:00:00.000Z',
    seated_at: '2026-12-17T04:20:00.000Z',
    finished_at: '2026-12-17T05:05:00.000Z',
    dining_duration_seconds: 2700,
  })

  assert.equal(entry.finishedAt, '2026-12-17T05:05:00.000Z')
  assert.equal(entry.diningDurationSeconds, 2700)
})

test('normalizeStaffEntry menghitung durasi dari timestamp bila kolom durasi tidak ada', () => {
  const entry = normalizeStaffEntry({
    id: 'entry-2b',
    queue_number: 8,
    name: 'Citra',
    party_size: 2,
    status: 'SELESAI',
    seated_at: '2026-12-17T04:20:00.000Z',
    finished_at: '2026-12-17T05:05:00.000Z',
  })

  assert.equal(entry.diningDurationSeconds, 2700)
})

test('normalizeStaffEntry memakai durasi database dan mengabaikan timestamp tidak valid', () => {
  const fromDb = normalizeStaffEntry({
    id: 'entry-2c',
    queue_number: 9,
    status: 'SELESAI',
    seated_at: '2026-12-17T04:20:00.000Z',
    finished_at: '2026-12-17T05:05:00.000Z',
    dining_duration_seconds: 1234,
  })
  const invalid = normalizeStaffEntry({
    id: 'entry-2d',
    queue_number: 10,
    status: 'SELESAI',
    seated_at: 'bukan-tanggal',
    finished_at: '2026-12-17T05:05:00.000Z',
  })

  assert.equal(fromDb.diningDurationSeconds, 1234)
  assert.equal(invalid.diningDurationSeconds, null)
})

test('normalizeStaffEntry memetakan pesanan beserta item dan catatannya', () => {
  const entry = normalizeStaffEntry({
    id: 'entry-3',
    queue_number: 5,
    name: 'Dewi',
    party_size: 2,
    status: 'MENUNGGU',
    orders: {
      note: null,
      total: 124000,
      order_items: [
        {
          qty: 3,
          note: 'Tanpa gula',
          price_snapshot: 32000,
          menu_items: { name: 'Butter Croissant' },
        },
        {
          qty: 1,
          note: null,
          price_snapshot: 28000,
          menu_items: { name: 'Iced Americano' },
        },
      ],
    },
  })

  assert.deepEqual(entry.order, {
    note: '',
    total: 124000,
    items: [
      {
        menuItemId: '',
        name: 'Butter Croissant',
        qty: 3,
        note: 'Tanpa gula',
        priceSnapshot: 32000,
      },
      {
        menuItemId: '',
        name: 'Iced Americano',
        qty: 1,
        note: '',
        priceSnapshot: 28000,
      },
    ],
  })
})

test('orderItemCount menjumlahkan qty seluruh item pesanan', () => {
  assert.equal(
    orderItemCount({
      items: [
        { qty: 3, name: 'Butter Croissant' },
        { qty: 1, name: 'Iced Americano' },
      ],
    }),
    4,
  )
  assert.equal(orderItemCount({ items: [] }), 0)
  assert.equal(orderItemCount({ items: [{ qty: '2' }, { qty: 0 }, { qty: -1 }] }), 2)
  assert.equal(orderItemCount(null), 0)
})

test('normalizeStaffEntry membawa waktu panggil dan tenggat kedatangan', () => {
  const entry = normalizeStaffEntry({
    id: 'entry-2',
    queue_number: 4,
    name: 'Sari',
    party_size: 2,
    status: 'DIPANGGIL',
    created_at: '2026-12-16T05:45:00.000Z',
    seated_at: null,
    called_at: '2026-12-16T06:00:00.000Z',
    arrive_deadline_at: '2026-12-16T06:15:00.000Z',
  })

  assert.equal(entry.calledAt, '2026-12-16T06:00:00.000Z')
  assert.equal(entry.arriveDeadlineAt, '2026-12-16T06:15:00.000Z')
})

test('hitung mundur kedatangan hanya tampil untuk DIPANGGIL yang punya tenggat', () => {
  assert.equal(
    shouldShowArriveCountdown({
      status: 'DIPANGGIL',
      arriveDeadlineAt: '2026-12-16T06:15:00.000Z',
    }),
    true,
  )
  assert.equal(
    shouldShowArriveCountdown({ status: 'DIPANGGIL', arriveDeadlineAt: null }),
    false,
  )
  assert.equal(
    shouldShowArriveCountdown({
      status: 'TERKONFIRMASI',
      arriveDeadlineAt: '2026-12-16T06:15:00.000Z',
    }),
    false,
  )
  assert.equal(shouldShowArriveCountdown(null), false)
})

test('splitStaffEntries memisahkan antrean aktif dan sedang makan lalu mengurutkan', () => {
  const entries = [
    normalizeStaffEntry({ id: 'b', queue_number: 5, status: 'SEDANG_MAKAN' }),
    normalizeStaffEntry({ id: 'a', queue_number: 4, status: 'DIPANGGIL' }),
    normalizeStaffEntry({ id: 'c', queue_number: 1, status: 'MENUNGGU' }),
    normalizeStaffEntry({ id: 'd', queue_number: 2, status: 'SELESAI' }),
    normalizeStaffEntry({ id: 'e', queue_number: 3, status: 'SEDANG_MAKAN' }),
  ]

  const { queueEntries, diningEntries } = splitStaffEntries(entries)

  assert.deepEqual(
    queueEntries.map((entry) => entry.id),
    ['c', 'a'],
  )
  assert.deepEqual(
    diningEntries.map((entry) => entry.id),
    ['e', 'b'],
  )
})

test('fetchStaffDashboard mengambil ringkasan dan baris antrean hari ini', async () => {
  const client = clientWith({
    summary: [
      {
        restaurant_id: 'resto-1',
        total_active: 2,
        estimate_minutes: 45,
      },
    ],
    rows: [
      {
        id: 'entry-2',
        queue_number: 2,
        name: 'Sari',
        party_size: 2,
        status: 'KONFIRMASI',
        created_at: '2026-12-16T05:50:00.000Z',
        seated_at: null,
      },
      {
        id: 'entry-1',
        queue_number: 1,
        name: 'Raka',
        party_size: 4,
        status: 'MENUNGGU',
        created_at: '2026-12-16T05:45:00.000Z',
        seated_at: null,
      },
      {
        id: 'entry-3',
        queue_number: 3,
        name: 'Bima',
        party_size: 2,
        status: 'SEDANG_MAKAN',
        created_at: '2026-12-16T05:40:00.000Z',
        seated_at: '2026-12-16T06:00:00.000Z',
      },
    ],
  })

  const result = await fetchStaffDashboard(client)

  assert.equal(result.restaurantId, 'resto-1')
  assert.deepEqual(result.overview, {
    totalActive: 2,
    estimateMinutes: 45,
    diningCount: 1,
  })
  assert.deepEqual(
    result.queueEntries.map((entry) => entry.displayNumber),
    ['A-101', 'A-102'],
  )
  assert.deepEqual(
    result.diningEntries.map((entry) => entry.name),
    ['Bima'],
  )
  assert.deepEqual(client.calls.slice(0, 2), [
    'get_queue_summary',
    'from:queue_entries',
  ])
  const selectedColumns = client.calls.find((call) =>
    call.startsWith('select:'),
  )
  assert.match(selectedColumns, /phone/)
  assert.match(selectedColumns, /called_at/)
  assert.match(selectedColumns, /arrive_deadline_at/)
  assert.match(selectedColumns, /orders\(/)
  assert.match(selectedColumns, /order_items\(/)
  assert.match(selectedColumns, /menu_items\(name\)/)
  assert.deepEqual(client.filters, [
    ['eq', 'restaurant_id', 'resto-1'],
    ['eq', 'queue_date', getJakartaDateString()],
    ['in', 'status', [...ACTIVE_QUEUE_STATUSES, 'SEDANG_MAKAN']],
  ])
  assert.deepEqual(client.ordering, {
    column: 'queue_number',
    options: { ascending: true },
  })
})

test('HISTORY_QUEUE_STATUSES mencakup selesai, dilewati, dan dibatalkan', () => {
  assert.deepEqual(HISTORY_QUEUE_STATUSES, [
    'SELESAI',
    'DILEWATI',
    'DIBATALKAN',
    'DIBATALKAN_OTOMATIS',
  ])
})

test('fetchStaffHistory mengambil baris berstatus akhir untuk restoran staf', async () => {
  const client = clientWith({
    summary: { restaurant_id: 'resto-1' },
    rows: [
      {
        id: 'entry-1',
        queue_number: 1,
        name: 'Raka',
        phone: '081234567890',
        party_size: 4,
        status: 'SELESAI',
        created_at: '2026-12-17T04:00:00.000Z',
        seated_at: '2026-12-17T04:20:00.000Z',
        finished_at: '2026-12-17T05:05:00.000Z',
        end_reason: 'selesai',
      },
      {
        id: 'entry-2',
        queue_number: 2,
        name: 'Sari',
        phone: '081234567891',
        party_size: 2,
        status: 'DILEWATI',
        created_at: '2026-12-17T04:10:00.000Z',
        seated_at: null,
        finished_at: null,
        end_reason: 'dilewati',
      },
      {
        id: 'entry-3',
        queue_number: 3,
        name: 'Bima',
        phone: '081234567892',
        party_size: 2,
        status: 'DIBATALKAN',
        created_at: '2026-12-17T04:15:00.000Z',
        seated_at: null,
        finished_at: null,
        end_reason: 'dibatalkan_pelanggan',
      },
    ],
  })

  const entries = await fetchStaffHistory(client)

  assert.deepEqual(
    entries.map((entry) => [entry.displayNumber, entry.name, entry.status]),
    [
      ['A-101', 'Raka', 'SELESAI'],
      ['A-103', 'Bima', 'DIBATALKAN'],
      ['A-102', 'Sari', 'DILEWATI'],
    ],
  )
  assert.equal(entries[0].finishedAt, '2026-12-17T05:05:00.000Z')
  assert.deepEqual(client.calls.slice(0, 2), [
    'get_queue_summary',
    'from:queue_entries',
  ])
  const selectedColumns = client.calls.find((call) =>
    call.startsWith('select:'),
  )
  assert.match(selectedColumns, /finished_at/)
  assert.match(selectedColumns, /seated_at/)
  assert.match(selectedColumns, /end_reason/)
  assert.deepEqual(client.filters, [
    ['eq', 'restaurant_id', 'resto-1'],
    ['in', 'status', HISTORY_QUEUE_STATUSES],
  ])
  assert.deepEqual(client.ordering, {
    column: 'created_at',
    options: { ascending: false },
  })
})

test('sortStaffHistory mengurutkan terbaru di atas tanpa mengubah array asli', () => {
  const entries = [
    {
      id: 'old-finished',
      queueNumber: 1,
      createdAt: '2026-12-17T04:00:00.000Z',
      finishedAt: '2026-12-17T05:00:00.000Z',
    },
    {
      id: 'new-finished',
      queueNumber: 2,
      createdAt: '2026-12-17T04:10:00.000Z',
      finishedAt: '2026-12-17T05:10:00.000Z',
    },
    {
      id: 'new-cancel',
      queueNumber: 3,
      createdAt: '2026-12-17T05:20:00.000Z',
      finishedAt: null,
    },
    {
      id: 'old-skip',
      queueNumber: 4,
      createdAt: '2026-12-17T04:30:00.000Z',
      finishedAt: null,
    },
  ]

  const sorted = sortStaffHistory(entries)

  assert.deepEqual(
    sorted.map((entry) => entry.id),
    ['new-cancel', 'new-finished', 'old-finished', 'old-skip'],
  )
  assert.equal(entries[0].id, 'old-finished')
})

test('sortStaffHistory memakai nomor antrean sebagai tie-breaker dan aman input kosong', () => {
  const sorted = sortStaffHistory([
    {
      id: 'lower',
      queueNumber: 5,
      createdAt: '2026-12-17T05:00:00.000Z',
      finishedAt: null,
    },
    {
      id: 'higher',
      queueNumber: 7,
      createdAt: '2026-12-17T05:00:00.000Z',
      finishedAt: null,
    },
  ])

  assert.deepEqual(sorted.map((entry) => entry.id), ['higher', 'lower'])
  assert.deepEqual(sortStaffHistory(null), [])
})

test('subscribeToStaffHistory berlangganan queue_entries saja lalu bisa dilepas', () => {
  const events = []
  const removed = []
  const client = {
    channel(name) {
      events.push(`channel:${name}`)
      const channel = {
        on(type, config, callback) {
          events.push({ type, config, callback })
          return channel
        },
        subscribe() {
          events.push('subscribe')
          return channel
        },
      }
      return channel
    },
    removeChannel(channel) {
      removed.push(channel)
    },
  }

  let changed = 0
  const unsubscribe = subscribeToStaffHistory(client, () => {
    changed += 1
  })

  assert.match(events[0], /^channel:staff-history-\d+$/)
  assert.equal(events[1].type, 'postgres_changes')
  assert.deepEqual(events[1].config, {
    event: '*',
    schema: 'public',
    table: 'queue_entries',
  })
  assert.equal(events[2], 'subscribe')

  events[1].callback()
  assert.equal(changed, 1)

  unsubscribe()
  assert.equal(removed.length, 1)
  assert.equal(subscribeToStaffHistory(null, () => {})(), undefined)
})

test('fetchStaffHistory mengembalikan daftar kosong bila restoran tidak ada', async () => {
  const client = clientWith({ summary: null, rows: [] })
  assert.deepEqual(await fetchStaffHistory(client), [])
})

test('fetchStaffHistory melempar error RPC dan error daftar', async () => {
  await assert.rejects(
    () =>
      fetchStaffHistory(
        clientWith({ summary: null, rpcError: { message: 'rpc gagal' } }),
      ),
    /rpc gagal/,
  )
  await assert.rejects(
    () =>
      fetchStaffHistory(
        clientWith({
          summary: { restaurant_id: 'resto-1' },
          rows: [],
          rowsError: { message: 'daftar gagal' },
        }),
      ),
    /daftar gagal/,
  )
  await assert.rejects(() => fetchStaffHistory(null), /Supabase belum dikonfigurasi/)
})

test('fetchStaffOverview mengembalikan ringkasan saja', async () => {
  const result = await fetchStaffOverview(
    clientWith({
      summary: { restaurant_id: 'resto-1', total_active: 1, estimate_minutes: 45 },
      rows: [],
    }),
  )
  assert.deepEqual(result, {
    totalActive: 1,
    estimateMinutes: 45,
    diningCount: 0,
  })
})

test('fetchStaffDashboard melempar error RPC dan error daftar', async () => {
  await assert.rejects(
    () =>
      fetchStaffDashboard(
        clientWith({ summary: null, rpcError: { message: 'rpc gagal' } }),
      ),
    /rpc gagal/,
  )

  await assert.rejects(
    () =>
      fetchStaffDashboard(
        clientWith({
          summary: { restaurant_id: 'resto-1', total_active: 1 },
          rowsError: { message: 'daftar gagal' },
        }),
      ),
    /daftar gagal/,
  )
  await assert.rejects(() => fetchStaffDashboard(null), /Supabase belum dikonfigurasi/)
})

test('Panggil hanya aktif untuk status TERKONFIRMASI', () => {
  assert.equal(canCallCustomer('TERKONFIRMASI'), true)
  for (const status of [
    'MENUNGGU',
    'KONFIRMASI',
    'DIPANGGIL',
    'SEDANG_MAKAN',
    'SELESAI',
    'DIBATALKAN',
  ]) {
    assert.equal(canCallCustomer(status), false, `status ${status} seharusnya nonaktif`)
  }
  assert.equal(CALL_DISABLED_REASON, 'Menunggu konfirmasi kedatangan')
})

test('callCustomer memanggil RPC call_customer dan mengembalikan baris yang diperbarui', async () => {
  const rpcCalls = []
  const client = {
    async rpc(name, params) {
      rpcCalls.push({ name, params })
      return {
        data: {
          id: 'entry-1',
          queue_number: 4,
          name: 'Raka',
          party_size: 3,
          status: 'DIPANGGIL',
          created_at: '2026-12-17T04:00:00.000Z',
          seated_at: null,
        },
        error: null,
      }
    },
  }

  const entry = await callCustomer(client, 'entry-1')

  assert.deepEqual(rpcCalls, [
    { name: 'call_customer', params: { p_queue_entry_id: 'entry-1' } },
  ])
  assert.equal(entry.id, 'entry-1')
  assert.equal(entry.displayNumber, 'A-104')
  assert.equal(entry.status, 'DIPANGGIL')
})

test('callCustomer menolak input kosong dan meneruskan pesan error server', async () => {
  await assert.rejects(() => callCustomer(null, 'entry-1'), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => callCustomer({}, ''), /ID antrean tidak ditemukan/)

  await assert.rejects(
    () =>
      callCustomer(
        {
          async rpc() {
            return {
              data: null,
              error: {
                message:
                  'Bisa dipanggil hanya dari status TERKONFIRMASI, bukan MENUNGGU',
              },
            }
          },
        },
        'entry-1',
      ),
    /hanya dari status TERKONFIRMASI/,
  )
})

test('Sudah duduk hanya aktif untuk status DIPANGGIL', () => {
  assert.equal(canSeatCustomer('DIPANGGIL'), true)
  for (const status of [
    'MENUNGGU',
    'KONFIRMASI',
    'TERKONFIRMASI',
    'SEDANG_MAKAN',
    'SELESAI',
    'DIBATALKAN',
  ]) {
    assert.equal(canSeatCustomer(status), false, `status ${status} seharusnya nonaktif`)
  }
  assert.equal(SEAT_DISABLED_REASON, 'Hanya untuk tamu yang sudah dipanggil')
})

test('seatCustomer memanggil RPC seat_customer dan mengembalikan baris yang diperbarui', async () => {
  const rpcCalls = []
  const client = {
    async rpc(name, params) {
      rpcCalls.push({ name, params })
      return {
        data: {
          id: 'entry-1',
          queue_number: 4,
          name: 'Raka',
          party_size: 3,
          status: 'SEDANG_MAKAN',
          created_at: '2026-12-17T04:00:00.000Z',
          seated_at: '2026-12-17T04:20:00.000Z',
          called_at: '2026-12-17T04:05:00.000Z',
          arrive_deadline_at: '2026-12-17T04:20:00.000Z',
        },
        error: null,
      }
    },
  }

  const entry = await seatCustomer(client, 'entry-1')

  assert.deepEqual(rpcCalls, [
    { name: 'seat_customer', params: { p_queue_entry_id: 'entry-1' } },
  ])
  assert.equal(entry.id, 'entry-1')
  assert.equal(entry.displayNumber, 'A-104')
  assert.equal(entry.status, 'SEDANG_MAKAN')
  assert.equal(entry.seatedAt, '2026-12-17T04:20:00.000Z')
})

test('seatCustomer menolak input kosong dan meneruskan pesan error server', async () => {
  await assert.rejects(() => seatCustomer(null, 'entry-1'), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => seatCustomer({}, ''), /ID antrean tidak ditemukan/)

  await assert.rejects(
    () =>
      seatCustomer(
        {
          async rpc() {
            return {
              data: null,
              error: {
                message: 'Bisa duduk hanya dari status DIPANGGIL, bukan TERKONFIRMASI',
              },
            }
          },
        },
        'entry-1',
      ),
    /hanya dari status DIPANGGIL/,
  )
})

test('Selesai makan hanya aktif untuk status SEDANG_MAKAN', () => {
  assert.equal(canFinishCustomer('SEDANG_MAKAN'), true)
  for (const status of [
    'MENUNGGU',
    'KONFIRMASI',
    'TERKONFIRMASI',
    'DIPANGGIL',
    'SELESAI',
    'DIBATALKAN',
  ]) {
    assert.equal(canFinishCustomer(status), false, `status ${status} seharusnya nonaktif`)
  }
})

test('finishCustomer memanggil RPC finish_customer dan mengembalikan baris yang diperbarui', async () => {
  const rpcCalls = []
  const client = {
    async rpc(name, params) {
      rpcCalls.push({ name, params })
      return {
        data: {
          id: 'entry-1',
          queue_number: 4,
          name: 'Raka',
          party_size: 3,
          status: 'SELESAI',
          created_at: '2026-12-17T04:00:00.000Z',
          seated_at: '2026-12-17T04:20:00.000Z',
          finished_at: '2026-12-17T05:05:00.000Z',
        },
        error: null,
      }
    },
  }

  const entry = await finishCustomer(client, 'entry-1')

  assert.deepEqual(rpcCalls, [
    { name: 'finish_customer', params: { p_queue_entry_id: 'entry-1' } },
  ])
  assert.equal(entry.id, 'entry-1')
  assert.equal(entry.displayNumber, 'A-104')
  assert.equal(entry.status, 'SELESAI')
  assert.equal(entry.finishedAt, '2026-12-17T05:05:00.000Z')
})

test('finishCustomer menolak input kosong dan meneruskan pesan error server', async () => {
  await assert.rejects(() => finishCustomer(null, 'entry-1'), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => finishCustomer({}, ''), /ID antrean tidak ditemukan/)

  await assert.rejects(
    () =>
      finishCustomer(
        {
          async rpc() {
            return {
              data: null,
              error: {
                message: 'Bisa selesai hanya dari status SEDANG_MAKAN, bukan DIPANGGIL',
              },
            }
          },
        },
        'entry-1',
      ),
    /hanya dari status SEDANG_MAKAN/,
  )
})

test('subscribeToStaffQueue berlangganan queue_entries, orders, dan order_items lalu bisa dilepas', () => {
  const events = []
  const removed = []
  const client = {
    channel(name) {
      events.push(`channel:${name}`)
      const channel = {
        on(type, config, callback) {
          events.push({ type, config, callback })
          return channel
        },
        subscribe() {
          events.push('subscribe')
          return channel
        },
      }
      return channel
    },
    removeChannel(channel) {
      removed.push(channel)
    },
  }

  let changed = 0
  const unsubscribe = subscribeToStaffQueue(client, () => {
    changed += 1
  })

  assert.match(events[0], /^channel:staff-queue-\d+$/)
  assert.equal(events[1].type, 'postgres_changes')
  assert.deepEqual(events[1].config, {
    event: '*',
    schema: 'public',
    table: 'queue_entries',
  })
  assert.deepEqual(events[2].config, {
    event: '*',
    schema: 'public',
    table: 'orders',
  })
  assert.deepEqual(events[3].config, {
    event: '*',
    schema: 'public',
    table: 'order_items',
  })
  assert.equal(events[4], 'subscribe')

  events[1].callback()
  events[2].callback()
  events[3].callback()
  assert.equal(changed, 3)

  unsubscribe()
  assert.equal(removed.length, 1)
  assert.equal(subscribeToStaffQueue(null, () => {})(), undefined)
})

const SKIP_DEADLINE = '2026-12-16T06:15:00.000Z'
const SKIP_ENTRY = { status: 'DIPANGGIL', arriveDeadlineAt: SKIP_DEADLINE }

test('canSkipCustomer sebelum tenggat: tetap terkunci', () => {
  assert.equal(
    canSkipCustomer(SKIP_ENTRY, Date.parse('2026-12-16T06:14:59.000Z')),
    false,
  )
})

test('canSkipCustomer tepat saat tenggat: sudah aktif', () => {
  assert.equal(canSkipCustomer(SKIP_ENTRY, Date.parse(SKIP_DEADLINE)), true)
})

test('canSkipCustomer sesudah tenggat: tetap aktif', () => {
  assert.equal(
    canSkipCustomer(SKIP_ENTRY, Date.parse('2026-12-16T06:15:01.000Z')),
    true,
  )
})

test('canSkipCustomer menolak status lain atau tenggat tidak valid', () => {
  assert.equal(
    canSkipCustomer(
      { status: 'TERKONFIRMASI', arriveDeadlineAt: '2026-12-16T06:15:00.000Z' },
      Date.parse('2026-12-16T07:00:00.000Z'),
    ),
    false,
  )
  assert.equal(
    canSkipCustomer({ status: 'DIPANGGIL', arriveDeadlineAt: null }, Date.now()),
    false,
  )
  assert.equal(
    canSkipCustomer(
      { status: 'DIPANGGIL', arriveDeadlineAt: 'bukan-tanggal' },
      Date.now(),
    ),
    false,
  )
  assert.equal(canSkipCustomer(null, Date.now()), false)
  assert.equal(SKIP_WAITING_REASON, 'Aktif setelah hitung mundur selesai')
})

test('skipCustomer memanggil RPC skip_customer dengan ID antrean', async () => {
  const rpcCalls = []
  const client = {
    async rpc(name, params) {
      rpcCalls.push({ name, params })
      return { data: 'Pelanggan dilewati', error: null }
    },
  }

  const result = await skipCustomer(client, 'entry-9')

  assert.deepEqual(rpcCalls, [
    { name: 'skip_customer', params: { p_queue_entry_id: 'entry-9' } },
  ])
  assert.equal(result, 'Pelanggan dilewati')
})

test('skipCustomer menolak input kosong dan meneruskan pesan error server', async () => {
  await assert.rejects(() => skipCustomer(null, 'entry-9'), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => skipCustomer({}, ''), /ID antrean tidak ditemukan/)

  await assert.rejects(
    () =>
      skipCustomer(
        {
          async rpc() {
            return {
              data: null,
              error: { message: 'Belum melewati tenggat kedatangan' },
            }
          },
        },
        'entry-9',
      ),
    /Belum melewati tenggat kedatangan/,
  )
})
