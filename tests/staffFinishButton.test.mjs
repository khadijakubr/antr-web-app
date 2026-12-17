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
const { default: StaffQueueTables } = await vite.ssrLoadModule(
  '/src/components/staff/StaffQueueTables.jsx',
)

after(async () => {
  await vite.close()
})

const DINING_ENTRY = {
  id: 'entry-1',
  displayNumber: 'A-104',
  name: 'Raka',
  partySize: 2,
  status: 'SEDANG_MAKAN',
  createdAt: '2026-12-17T05:45:00.000Z',
  arriveDeadlineAt: null,
  order: { note: '', total: 0, items: [] },
}

function renderTables(props = {}) {
  return renderToStaticMarkup(
    React.createElement(StaffQueueTables, {
      queueEntries: [],
      diningEntries: [DINING_ENTRY],
      status: 'ready',
      ...props,
    }),
  )
}

test('tabel Sedang Makan menampilkan tombol Selesai makan', () => {
  const html = renderTables()
  const button = html.match(/<button[^>]*>Selesai makan<\/button>/)?.[0] ?? ''

  assert.ok(button, 'tombol Selesai makan dirender')
  assert.doesNotMatch(button, /\sdisabled=""/)
  assert.match(button, /data-finish-entry="entry-1"/)
})

test('tombol Selesai makan nonaktif saat aksi sedang diproses', () => {
  const html = renderTables({ finishingId: 'entry-1' })
  const button = html.match(/<button[^>]*>Menyelesaikan…<\/button>/)?.[0] ?? ''

  assert.ok(button, 'tombol memakai label proses')
  assert.match(button, /\sdisabled=""/)
})

test('tombol Selesai makan tidak tampil di tabel Antrean', () => {
  const html = renderTables({
    queueEntries: [{ ...DINING_ENTRY, status: 'TERKONFIRMASI' }],
    diningEntries: [],
  })

  assert.doesNotMatch(html, /Selesai makan/)
})
