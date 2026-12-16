import test from 'node:test'
import assert from 'node:assert/strict'
import {
  QUEUE_STATUS_META,
  canCustomerCancelQueue,
  getQueueStatusMeta,
  getStaffQueueStatusMeta,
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

test('pelanggan hanya dapat membatalkan antrean dari MENUNGGU atau KONFIRMASI', () => {
  assert.equal(canCustomerCancelQueue('MENUNGGU'), true)
  assert.equal(canCustomerCancelQueue('KONFIRMASI'), true)
  for (const status of [
    'TERKONFIRMASI',
    'DIPANGGIL',
    'SEDANG_MAKAN',
    'SELESAI',
    'DIBATALKAN',
    'DIBATALKAN_OTOMATIS',
    'DILEWATI',
  ]) {
    assert.equal(canCustomerCancelQueue(status), false, status)
  }
  assert.equal(canCustomerCancelQueue(''), false)
  assert.equal(canCustomerCancelQueue(null), false)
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

test('lima status dashboard staf punya label dan warna berbeda sesuai palet', () => {
  assert.deepEqual(getStaffQueueStatusMeta('MENUNGGU'), {
    label: 'Menunggu',
    color: '#78909C',
  })
  assert.deepEqual(getStaffQueueStatusMeta('KONFIRMASI'), {
    label: 'Konfirmasi',
    color: '#F5A623',
  })
  assert.deepEqual(getStaffQueueStatusMeta('TERKONFIRMASI'), {
    label: 'Terkonfirmasi',
    color: '#4A90D9',
  })
  assert.deepEqual(getStaffQueueStatusMeta('DIPANGGIL'), {
    label: 'Dipanggil',
    color: '#43A047',
  })
  assert.deepEqual(getStaffQueueStatusMeta('SEDANG_MAKAN'), {
    label: 'Sedang Makan',
    color: '#26A69A',
  })

  const colors = [
    'MENUNGGU',
    'KONFIRMASI',
    'TERKONFIRMASI',
    'DIPANGGIL',
    'SEDANG_MAKAN',
  ].map((status) => getStaffQueueStatusMeta(status).color)
  assert.equal(new Set(colors).size, 5)
})
