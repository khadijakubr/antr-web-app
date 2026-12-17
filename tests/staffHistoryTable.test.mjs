import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
})
const { default: StaffHistoryTable } = await vite.ssrLoadModule(
  '/src/components/staff/StaffHistoryTable.jsx',
)

after(async () => {
  await vite.close()
})

const ENTRIES = [
  {
    id: 'entry-1',
    displayNumber: 'A-101',
    name: 'Raka',
    partySize: 4,
    status: 'SELESAI',
    finishedAt: '2026-12-17T05:05:00.000Z',
    diningDurationSeconds: 2700,
  },
  {
    id: 'entry-2',
    displayNumber: 'A-102',
    name: 'Sari',
    partySize: 2,
    status: 'DILEWATI',
    finishedAt: null,
    diningDurationSeconds: null,
  },
  {
    id: 'entry-3',
    displayNumber: 'A-103',
    name: 'Bima',
    partySize: 2,
    status: 'DIBATALKAN',
    finishedAt: null,
    diningDurationSeconds: null,
  },
  {
    id: 'entry-4',
    displayNumber: 'A-104',
    name: 'Dewi',
    partySize: 3,
    status: 'DIBATALKAN_OTOMATIS',
    finishedAt: null,
    diningDurationSeconds: null,
  },
]

function renderTable(props = {}) {
  return renderToStaticMarkup(
    React.createElement(StaffHistoryTable, {
      entries: ENTRIES,
      status: 'ready',
      ...props,
    }),
  )
}

test('tabel Riwayat menampilkan hasil dengan badge status sesuai warna', () => {
  const html = renderTable()

  assert.match(html, /data-history-table/)
  assert.match(html, /<th[^>]*>No<\/th>/)
  assert.match(html, /<th[^>]*>Nama<\/th>/)
  assert.match(html, /<th[^>]*>Jumlah<\/th>/)
  assert.match(html, /<th[^>]*>Durasi Makan<\/th>/)
  assert.match(html, /<th[^>]*>Hasil<\/th>/)

  assert.match(html, /data-history-row="entry-1"/)
  assert.match(html, /data-history-row="entry-4"/)
  assert.match(html, /data-status="SELESAI"/)
  assert.match(html, /data-status="DILEWATI"/)
  assert.match(html, /data-status="DIBATALKAN"/)
  assert.match(html, /data-status="DIBATALKAN_OTOMATIS"/)

  assert.match(html, />Selesai</)
  assert.match(html, />Dilewati</)
  assert.match(html, />Dibatalkan</)
  assert.match(html, />Dibatalkan Otomatis</)
  assert.match(html, /color:#455A64/)
  assert.match(html, /color:#9E9E9E/)
  assert.match(html, /color:#E53935/)
})

test('tabel Riwayat menampilkan durasi makan per pelanggan', () => {
  const html = renderTable()

  assert.match(html, /data-history-duration="entry-1"[^>]*>45 menit</)
  assert.match(html, /data-history-duration="entry-2"[^>]*>—</)
  assert.match(html, /data-history-duration="entry-3"[^>]*>—</)
  assert.match(html, /data-history-duration="entry-4"[^>]*>—</)
})

test('tabel Riwayat menampilkan keadaan kosong saat belum ada hasil', () => {
  const html = renderTable({ entries: [] })

  assert.match(html, /Belum ada riwayat antrean\./)
  assert.doesNotMatch(html, /data-history-row/)
})

test('tabel Riwayat menampilkan baris loading tanpa keadaan kosong', () => {
  const html = renderTable({ entries: [], status: 'loading' })

  assert.match(html, /data-history-loading/)
  assert.doesNotMatch(html, /Belum ada riwayat antrean\./)
})
