import test from 'node:test'
import assert from 'node:assert/strict'
import {
  QUEUE_STORAGE_KEY,
  clearQueueEntryId,
  ensureAnonymousSession,
  fetchQueueInfo,
  joinQueue,
  normalizeQueueInfo,
  readQueueEntryId,
  saveQueueEntryId,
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

test('fetchQueueInfo menolak id kosong', async () => {
  await assert.rejects(
    () => fetchQueueInfo(clientWithSession(), ''),
    /ID antrean tidak ditemukan/,
  )
})
