import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchStaffOverview,
  getJakartaDateString,
  normalizeStaffOverview,
} from '../src/lib/staffDashboard.js'

function clientWith({ summary, count = 0, rpcError = null, countError = null }) {
  const calls = []
  const filters = []
  return {
    calls,
    filters,
    async rpc(name) {
      calls.push(name)
      return { data: summary, error: rpcError }
    },
    from(table) {
      calls.push(`from:${table}`)
      const builder = {
        select(_columns, options) {
          calls.push(`select:${options?.count ?? ''}`)
          return builder
        },
        eq(column, value) {
          filters.push([column, value])
          return builder
        },
        then(resolve) {
          resolve({ count, error: countError })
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
    normalizeStaffOverview(
      { total_active: 5, estimate_minutes: 45 },
      2,
    ),
    { totalActive: 5, estimateMinutes: 45, diningCount: 2 },
  )
  assert.deepEqual(normalizeStaffOverview(null, null), {
    totalActive: 0,
    estimateMinutes: 0,
    diningCount: 0,
  })
})

test('fetchStaffOverview mengambil ringkasan dan menghitung SEDANG_MAKAN hari ini', async () => {
  const client = clientWith({
    summary: [
      {
        restaurant_id: 'resto-1',
        total_active: 4,
        estimate_minutes: 45,
      },
    ],
    count: 3,
  })

  const result = await fetchStaffOverview(client)

  assert.deepEqual(result, {
    totalActive: 4,
    estimateMinutes: 45,
    diningCount: 3,
  })
  assert.deepEqual(client.calls.slice(0, 2), [
    'get_queue_summary',
    'from:queue_entries',
  ])
  assert.deepEqual(client.filters, [
    ['restaurant_id', 'resto-1'],
    ['queue_date', getJakartaDateString()],
    ['status', 'SEDANG_MAKAN'],
  ])
})

test('fetchStaffOverview melempar error RPC dan error hitung', async () => {
  await assert.rejects(
    () =>
      fetchStaffOverview(
        clientWith({ summary: null, rpcError: { message: 'rpc gagal' } }),
      ),
    /rpc gagal/,
  )

  await assert.rejects(
    () =>
      fetchStaffOverview(
        clientWith({
          summary: { restaurant_id: 'resto-1', total_active: 1 },
          countError: { message: 'hitung gagal' },
        }),
      ),
    /hitung gagal/,
  )
  await assert.rejects(() => fetchStaffOverview(null), /Supabase belum dikonfigurasi/)
})
