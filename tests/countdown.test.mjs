import test from 'node:test'
import assert from 'node:assert/strict'
import { formatCountdown, getRemainingMs } from '../src/lib/countdown.js'

test('getRemainingMs menghitung selisih deadline dengan waktu sekarang', () => {
  const now = Date.parse('2026-12-16T10:00:00.000Z')
  assert.equal(
    getRemainingMs('2026-12-16T10:05:00.000Z', now),
    5 * 60 * 1000,
  )
})

test('getRemainingMs berhenti di 0 saat tenggat lewat atau tidak valid', () => {
  const now = Date.parse('2026-12-16T10:00:00.000Z')
  assert.equal(getRemainingMs('2026-12-16T09:59:00.000Z', now), 0)
  assert.equal(getRemainingMs(null, now), 0)
  assert.equal(getRemainingMs('bukan-tanggal', now), 0)
})

test('formatCountdown menampilkan mm:ss', () => {
  assert.equal(formatCountdown(5 * 60 * 1000), '05:00')
  assert.equal(formatCountdown(61 * 1000), '01:01')
  assert.equal(formatCountdown(9 * 60 * 1000 + 500), '09:01')
  assert.equal(formatCountdown(0), '00:00')
  assert.equal(formatCountdown(-5000), '00:00')
})
