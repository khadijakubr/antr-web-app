import test from 'node:test'
import assert from 'node:assert/strict'
import {
  QUEUE_STORAGE_KEY,
  cancelQueue,
  clearQueueEntryId,
  confirmArrival,
  ensureAnonymousSession,
  fetchQueueGuest,
  fetchQueueInfo,
  joinQueue,
  normalizeQueueInfo,
  readQueueEntryId,
  saveQueueEntryId,
  subscribeToQueueEntry,
} from '../src/lib/queue.js'

function fakeStorage(initial = {}) {
  const values = { ...initial }
  return {
    getItem(key) {
      return Object.hasOwn(values, key) ? values[key] : null
    },
    setItem(key, value) {
      values[key] = String(value)
    },
    removeItem(key) {
      delete values[key]
    },
  }
}

function clientWithSession(session = { access_token: 'token' }) {
  return {
    auth: {
      async getSession() {
        return { data: { session }, error: null }
      },
      async signInAnonymously() {
        throw new Error('tidak boleh dipanggil saat sesi sudah ada')
      },
    },
  }
}

test('saveQueueEntryId menyimpan id, read membacanya, clear menghapusnya', () => {
  const storage = fakeStorage()
  saveQueueEntryId('entry-123', storage)
  assert.equal(storage.getItem(QUEUE_STORAGE_KEY), 'entry-123')
  assert.equal(readQueueEntryId(storage), 'entry-123')
  clearQueueEntryId(storage)
  assert.equal(readQueueEntryId(storage), '')
})

test('saveQueueEntryId menolak id kosong', () => {
  assert.throws(() => saveQueueEntryId('  ', fakeStorage()), /ID antrean kosong/)
})

test('ensureAnonymousSession memakai sesi yang sudah ada', async () => {
  const session = await ensureAnonymousSession(clientWithSession())
  assert.equal(session.access_token, 'token')
})

test('ensureAnonymousSession membuat sesi anonim bila belum ada', async () => {
  const calls = []
  const client = {
    auth: {
      async getSession() {
        calls.push('getSession')
        return { data: { session: null }, error: null }
      },
      async signInAnonymously() {
        calls.push('signInAnonymously')
        return {
          data: { session: { access_token: 'anon-token' } },
          error: null,
        }
      },
    },
  }

  const session = await ensureAnonymousSession(client)
  assert.deepEqual(calls, ['getSession', 'signInAnonymously'])
  assert.equal(session.access_token, 'anon-token')
})

test('ensureAnonymousSession memberi pesan jelas bila Supabase kosong', async () => {
  await assert.rejects(
    () => ensureAnonymousSession(null),
    /Supabase belum dikonfigurasi/,
  )
})

test('joinQueue memanggil join_queue dengan data form yang sudah bersih', async () => {
  const rpcCalls = []
  const client = clientWithSession()
  client.rpc = async (name, args) => {
    rpcCalls.push({ name, args })
    return { data: { id: 'entry-123', queue_number: 1 }, error: null }
  }

  const entry = await joinQueue(client, {
    name: 'Raka',
    partySize: 2,
    phone: '081234567890',
  })

  assert.deepEqual(rpcCalls, [
    {
      name: 'join_queue',
      args: {
        p_restaurant_slug: 'salted',
        p_name: 'Raka',
        p_party_size: 2,
        p_phone: '081234567890',
        p_note: null,
        p_items: [],
      },
    },
  ])
  assert.equal(entry.id, 'entry-123')
})

test('joinQueue meneruskan pesan error server', async () => {
  const client = clientWithSession()
  client.rpc = async () => ({
    data: null,
    error: { message: 'Kamu masih punya antrean aktif' },
  })

  await assert.rejects(
    () =>
      joinQueue(client, { name: 'Raka', partySize: 2, phone: '081234567890' }),
    /masih punya antrean aktif/,
  )
})

test('normalizeQueueInfo mengambil baris pertama dan mengubah nama field', () => {
  assert.deepEqual(
    normalizeQueueInfo([
      {
        entry_id: 'entry-123',
        status: 'MENUNGGU',
        queue_number: 4,
        display_number: 'A-104',
        groups_in_front: 3,
        position_number: 4,
        estimate_minutes: 45,
        confirm_deadline_at: '2026-12-16T10:05:00+00:00',
        arrive_deadline_at: null,
      },
    ]),
    {
      id: 'entry-123',
      status: 'MENUNGGU',
      queueNumber: 4,
      displayNumber: 'A-104',
      groupsInFront: 3,
      positionNumber: 4,
      estimateMinutes: 45,
      confirmDeadlineAt: '2026-12-16T10:05:00+00:00',
      arriveDeadlineAt: null,
    },
  )
})

test('fetchQueueInfo memanggil RPC dengan entry id', async () => {
  const rpcCalls = []
  const client = clientWithSession()
  client.rpc = async (name, args) => {
    rpcCalls.push({ name, args })
    return {
      data: [
        {
          entry_id: 'entry-123',
          status: 'MENUNGGU',
          queue_number: 4,
          display_number: 'A-104',
          groups_in_front: 3,
          position_number: 4,
          estimate_minutes: 45,
        },
      ],
      error: null,
    }
  }

  const info = await fetchQueueInfo(client, 'entry-123')
  assert.deepEqual(rpcCalls, [
    { name: 'get_queue_info', args: { p_entry_id: 'entry-123' } },
  ])
  assert.equal(info.displayNumber, 'A-104')
})

test('subscribeToQueueEntry mendengarkan UPDATE baris sendiri dan bisa dilepas', () => {
  const events = []
  const channel = {
    on(type, config, handler) {
      events.push({ step: 'on', type, config })
      this.handler = handler
      return this
    },
    subscribe() {
      events.push({ step: 'subscribe' })
      return this
    },
  }
  const client = {
    channel(name) {
      events.push({ step: 'channel', name })
      return channel
    },
    removeChannel(removed) {
      events.push({ step: 'remove', same: removed === channel })
    },
  }

  let changes = 0
  const unsubscribe = subscribeToQueueEntry(client, 'entry-123', () => {
    changes += 1
  })

  assert.match(events[0].name, /^queue-entry-entry-123-\d+$/)
  assert.deepEqual(events.slice(1), [
    {
      step: 'on',
      type: 'postgres_changes',
      config: {
        event: 'UPDATE',
        schema: 'public',
        table: 'queue_entries',
        filter: 'id=eq.entry-123',
      },
    },
    { step: 'subscribe' },
  ])

  channel.handler({ new: { id: 'entry-123', status: 'KONFIRMASI' } })
  assert.equal(changes, 1)

  unsubscribe()
  assert.deepEqual(events.at(-1), { step: 'remove', same: true })
})

test('fetchQueueGuest mengambil nama dan jumlah orang milik pelanggan', async () => {
  const calls = []
  const query = {
    select(columns) {
      calls.push({ step: 'select', columns })
      return this
    },
    eq(column, value) {
      calls.push({ step: 'eq', column, value })
      return this
    },
    async single() {
      calls.push({ step: 'single' })
      return { data: { name: 'Raka', party_size: 3 }, error: null }
    },
  }
  const client = {
    from(table) {
      calls.push({ step: 'from', table })
      return query
    },
  }

  const guest = await fetchQueueGuest(client, 'entry-123')
  assert.deepEqual(guest, { name: 'Raka', partySize: 3 })
  assert.deepEqual(calls, [
    { step: 'from', table: 'queue_entries' },
    { step: 'select', columns: 'name, party_size' },
    { step: 'eq', column: 'id', value: 'entry-123' },
    { step: 'single' },
  ])
})

test('confirmArrival memanggil RPC confirm_arrival dan mengembalikan data', async () => {
  const rpcCalls = []
  const client = clientWithSession()
  client.rpc = async (name, args) => {
    rpcCalls.push({ name, args })
    return {
      data: { id: 'entry-123', status: 'TERKONFIRMASI' },
      error: null,
    }
  }

  const entry = await confirmArrival(client, 'entry-123')
  assert.deepEqual(rpcCalls, [
    { name: 'confirm_arrival', args: { p_queue_entry_id: 'entry-123' } },
  ])
  assert.equal(entry.status, 'TERKONFIRMASI')
})

test('confirmArrival menolak input kosong dan meneruskan error server', async () => {
  await assert.rejects(() => confirmArrival(null, 'entry-123'), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => confirmArrival({ rpc() {} }, ''), /ID antrean tidak ditemukan/)

  const client = {
    async rpc() {
      return {
        data: null,
        error: { message: 'Batas waktu konfirmasi sudah lewat' },
      }
    },
  }
  await assert.rejects(
    () => confirmArrival(client, 'entry-123'),
    /Batas waktu konfirmasi sudah lewat/,
  )

  const emptyClient = { async rpc() { return { data: null, error: null } } }
  await assert.rejects(
    () => confirmArrival(emptyClient, 'entry-123'),
    /Server tidak mengembalikan data antrean/,
  )
})

test('cancelQueue memanggil RPC cancel_queue dan mengembalikan pesan server', async () => {
  const rpcCalls = []
  const client = clientWithSession()
  client.rpc = async (name, args) => {
    rpcCalls.push({ name, args })
    return { data: 'Antrean dibatalkan', error: null }
  }

  const message = await cancelQueue(client, 'entry-123')
  assert.deepEqual(rpcCalls, [
    { name: 'cancel_queue', args: { p_queue_entry_id: 'entry-123' } },
  ])
  assert.equal(message, 'Antrean dibatalkan')
})

test('cancelQueue menolak input kosong dan meneruskan error server', async () => {
  await assert.rejects(() => cancelQueue(null, 'entry-123'), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => cancelQueue({ rpc() {} }, ''), /ID antrean tidak ditemukan/)

  const client = {
    async rpc() {
      return {
        data: null,
        error: { message: 'Tidak dapat membatalkan antrean saat status TERKONFIRMASI' },
      }
    },
  }
  await assert.rejects(
    () => cancelQueue(client, 'entry-123'),
    /Tidak dapat membatalkan antrean/,
  )
})

test('fetchQueueGuest menolak id kosong dan meneruskan error server', async () => {
  await assert.rejects(
    () => fetchQueueGuest({ from() {} }, ''),
    /ID antrean tidak ditemukan/,
  )

  const client = {
    from() {
      return {
        select() {
          return this
        },
        eq() {
          return this
        },
        async single() {
          return { data: null, error: { message: 'Antrean tidak ditemukan' } }
        },
      }
    },
  }
  await assert.rejects(
    () => fetchQueueGuest(client, 'entry-404'),
    /Antrean tidak ditemukan/,
  )
})

test('subscribeToQueueEntry aman bila client/id tidak ada', () => {
  assert.equal(typeof subscribeToQueueEntry(null, 'entry-123', () => {}), 'function')
  assert.equal(typeof subscribeToQueueEntry({}, '', () => {}), 'function')
})

test('fetchQueueInfo menolak id kosong', async () => {
  await assert.rejects(
    () => fetchQueueInfo(clientWithSession(), ''),
    /ID antrean tidak ditemukan/,
  )
})
