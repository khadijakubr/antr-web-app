import test from 'node:test'
import assert from 'node:assert/strict'
import { formatWibTime } from '../src/lib/format.js'

test('formatWibTime mengubah UTC ke WIB 24 jam', () => {
  assert.equal(formatWibTime('2026-12-16T05:45:00.000Z'), '12:45')
  assert.equal(formatWibTime('2026-12-16T17:05:00.000Z'), '00:05')
  assert.equal(formatWibTime('2026-12-16T00:00:00.000Z'), '07:00')
})

test('formatWibTime aman untuk tanggal tidak valid', () => {
  assert.equal(formatWibTime('bukan-tanggal'), '--:--')
})
