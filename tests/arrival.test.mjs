import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getQueueEndedNotice,
  getQueueEndedScreen,
  shouldShowArrivalPopup,
  shouldShowTableReadyPopup,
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

test('pop-up meja siap hanya tampil saat DIPANGGIL dengan tenggat server', () => {
  assert.equal(
    shouldShowTableReadyPopup({
      status: 'DIPANGGIL',
      arriveDeadlineAt: '2026-12-17T05:15:00.000Z',
    }),
    true,
  )
  assert.equal(
    shouldShowTableReadyPopup({ status: 'DIPANGGIL', arriveDeadlineAt: null }),
    false,
  )
  for (const status of ['MENUNGGU', 'KONFIRMASI', 'TERKONFIRMASI', 'SEDANG_MAKAN', 'DILEWATI']) {
    assert.equal(
      shouldShowTableReadyPopup({
        status,
        arriveDeadlineAt: '2026-12-17T05:15:00.000Z',
      }),
      false,
      `status ${status} tidak boleh menampilkan pop-up meja siap`,
    )
  }
  assert.equal(shouldShowTableReadyPopup(null), false)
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

test('getQueueEndedScreen membedakan batal manual dan batal otomatis', () => {
  const manual = getQueueEndedScreen('DIBATALKAN')
  assert.equal(manual.title, 'Antrean dibatalkan')
  assert.match(manual.description, /membatalkan/i)

  const auto = getQueueEndedScreen('DIBATALKAN_OTOMATIS')
  assert.equal(auto.title, 'Dibatalkan otomatis')
  assert.match(auto.description, /waktu konfirmasi/i)

  const skipped = getQueueEndedScreen('DILEWATI')
  assert.equal(skipped.title, 'Antrean dilewati')
  assert.match(skipped.description, /tidak hadir/i)

  for (const status of ['SELESAI', 'MENUNGGU', null]) {
    assert.equal(getQueueEndedScreen(status), null, String(status))
  }
})
