import test from 'node:test'
import assert from 'node:assert/strict'
import {
  QUEUE_STATUS_META,
  getQueueStatusMeta,
  isTerminalQueueStatus,
} from '../src/lib/queueStatus.js'

test('empat status utama punya label dan warna sesuai palet', () => {
  assert.deepEqual(getQueueStatusMeta('MENUNGGU'), {
    label: 'Menunggu',
    color: '#78909C',
  })
  assert.deepEqual(getQueueStatusMeta('KONFIRMASI'), {
    label: 'Konfirmasi',
    color: '#F5A623',
  })
  assert.deepEqual(getQueueStatusMeta('TERKONFIRMASI'), {
    label: 'Terkonfirmasi',
    color: '#4A90D9',
  })
  assert.deepEqual(getQueueStatusMeta('DIPANGGIL'), {
    label: 'Meja siap',
    color: '#43A047',
  })
})

test('semua status dalam enum punya metadata', () => {
  const statuses = [
    'MENUNGGU',
    'KONFIRMASI',
    'TERKONFIRMASI',
    'DIPANGGIL',
    'SEDANG_MAKAN',
    'SELESAI',
    'DIBATALKAN',
    'DIBATALKAN_OTOMATIS',
    'DILEWATI',
  ]
  for (const status of statuses) {
    assert.ok(QUEUE_STATUS_META[status], `metadata ${status} hilang`)
    assert.match(QUEUE_STATUS_META[status].color, /^#[0-9A-F]{6}$/)
  }
})

test('status akhir dikenali untuk menyembunyikan kartu', () => {
  for (const status of [
    'SELESAI',
    'DIBATALKAN',
    'DIBATALKAN_OTOMATIS',
    'DILEWATI',
  ]) {
    assert.equal(isTerminalQueueStatus(status), true, status)
  }
  for (const status of [
    'MENUNGGU',
    'KONFIRMASI',
    'TERKONFIRMASI',
    'DIPANGGIL',
    'SEDANG_MAKAN',
  ]) {
    assert.equal(isTerminalQueueStatus(status), false, status)
  }
  assert.equal(isTerminalQueueStatus(''), false)
  assert.equal(isTerminalQueueStatus(null), false)
})

test('status asing/tidak dikenal memakai fallback aman', () => {
  assert.deepEqual(getQueueStatusMeta('ANEh'), {
    label: 'ANEh',
    color: '#78909C',
  })
  assert.deepEqual(getQueueStatusMeta(''), {
    label: 'Status antrean',
    color: '#78909C',
  })
})
