import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatDiningDuration,
  formatQueueDisplay,
  formatWibTime,
} from '../src/lib/format.js'

test('formatWibTime mengubah UTC ke WIB 24 jam', () => {
  assert.equal(formatWibTime('2026-12-16T05:45:00.000Z'), '12:45')
  assert.equal(formatWibTime('2026-12-16T17:05:00.000Z'), '00:05')
  assert.equal(formatWibTime('2026-12-16T00:00:00.000Z'), '07:00')
})

test('formatWibTime aman untuk tanggal tidak valid', () => {
  assert.equal(formatWibTime('bukan-tanggal'), '--:--')
})

test('formatQueueDisplay menampilkan nomor antrean staf', () => {
  assert.equal(formatQueueDisplay(1), 'A-101')
  assert.equal(formatQueueDisplay(25), 'A-125')
  assert.equal(formatQueueDisplay(0), '—')
  assert.equal(formatQueueDisplay('bukan-angka'), '—')
})

test('formatDiningDuration menampilkan detik, menit, dan jam', () => {
  assert.equal(formatDiningDuration(2), '2 detik')
  assert.equal(formatDiningDuration(59), '59 detik')
  assert.equal(formatDiningDuration(60), '1 menit')
  assert.equal(formatDiningDuration(2700), '45 menit')
  assert.equal(formatDiningDuration(3900), '1 jam 5 menit')
  assert.equal(formatDiningDuration(7200), '2 jam')
})

test('formatDiningDuration aman untuk nilai kosong atau tidak valid', () => {
  assert.equal(formatDiningDuration(null), '—')
  assert.equal(formatDiningDuration(undefined), '—')
  assert.equal(formatDiningDuration(''), '—')
  assert.equal(formatDiningDuration(-5), '—')
  assert.equal(formatDiningDuration('bukan-angka'), '—')
})
