import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchQueueSummary,
  formatEstimateMinutes,
  normalizeQueueSummary,
} from '../src/lib/summary.js'

test('normalizeQueueSummary mengambil baris pertama dari array RPC', () => {
  assert.deepEqual(
    normalizeQueueSummary([
      {
        total_active: 4,
        estimate_minutes: 40,
        active_tables: 6,
        dine_in_minutes: 45,
        near_turn_minutes: 10,
      },
    ]),
    {
      totalActive: 4,
      estimateMinutes: 40,
      activeTables: 6,
      dineInMinutes: 45,
      nearTurnMinutes: 10,
    },
  )
})

test('normalizeQueueSummary menerima objek tunggal', () => {
  assert.deepEqual(
    normalizeQueueSummary({
      total_active: 0,
      estimate_minutes: 0,
      active_tables: 6,
      dine_in_minutes: 45,
      near_turn_minutes: 10,
    }),
    {
      totalActive: 0,
      estimateMinutes: 0,
      activeTables: 6,
      dineInMinutes: 45,
      nearTurnMinutes: 10,
    },
  )
})

test('normalizeQueueSummary mengembalikan null bila data kosong', () => {
  assert.equal(normalizeQueueSummary([]), null)
  assert.equal(normalizeQueueSummary(null), null)
})

test('formatEstimateMinutes menampilkan menit sebagai mm:ss', () => {
  assert.equal(formatEstimateMinutes(40), '40:00')
  assert.equal(formatEstimateMinutes(0), '0:00')
  assert.equal(formatEstimateMinutes(125), '125:00')
})

test('formatEstimateMinutes menjaga nilai tidak valid tetap aman', () => {
  assert.equal(formatEstimateMinutes(null), '0:00')
  assert.equal(formatEstimateMinutes(-5), '0:00')
})

test('fetchQueueSummary memanggil RPC get_queue_summary dan menormalisasi hasil', async () => {
  const calls = []
  const client = {
    async rpc(name) {
      calls.push(name)
      return {
        data: [{ total_active: 2, estimate_minutes: 45 }],
        error: null,
      }
    },
  }

  const result = await fetchQueueSummary(client)

  assert.deepEqual(calls, ['get_queue_summary'])
  assert.equal(result.totalActive, 2)
  assert.equal(result.estimateMinutes, 45)
})

test('fetchQueueSummary melempar pesan error dari Supabase', async () => {
  const client = {
    async rpc() {
      return { data: null, error: { message: 'database sedang sibuk' } }
    },
  }

  await assert.rejects(
    () => fetchQueueSummary(client),
    /database sedang sibuk/,
  )
})

test('fetchQueueSummary memberi pesan jelas bila Supabase belum diatur', async () => {
  await assert.rejects(
    () => fetchQueueSummary(null),
    /Supabase belum dikonfigurasi/,
  )
})
