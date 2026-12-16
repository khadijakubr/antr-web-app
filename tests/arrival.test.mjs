import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldShowArrivalPopup } from '../src/lib/arrival.js'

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
