import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getQueueEndedNotice,
  shouldShowArrivalPopup,
} from '../src/lib/arrival.js'

test('pop-up konfirmasi hanya tampil saat KONFIRMASI dengan tenggat server', () => {
  assert.equal(
    shouldShowArrivalPopup({
      status: 'KONFIRMASI',
      confirmDeadlineAt: '2026-12-17T05:00:00.000Z',
    }),
    true,
  )
  assert.equal(
    shouldShowArrivalPopup({ status: 'KONFIRMASI', confirmDeadlineAt: null }),
    false,
  )
  for (const status of ['MENUNGGU', 'TERKONFIRMASI', 'DIPANGGIL', 'SELESAI']) {
    assert.equal(
      shouldShowArrivalPopup({
        status,
        confirmDeadlineAt: '2026-12-17T05:00:00.000Z',
      }),
      false,
      `status ${status} tidak boleh menampilkan pop-up`,
    )
  }
  assert.equal(shouldShowArrivalPopup(null), false)
})

test('getQueueEndedNotice menjelaskan alasan antrean berakhir', () => {
  assert.match(
    getQueueEndedNotice('DIBATALKAN_OTOMATIS'),
    /Waktu konfirmasi habis/,
  )
  assert.match(getQueueEndedNotice('DIBATALKAN'), /dibatalkan/i)
  assert.equal(getQueueEndedNotice('SELESAI'), '')
  assert.equal(getQueueEndedNotice('DILEWATI'), '')
  assert.equal(getQueueEndedNotice(null), '')
})
