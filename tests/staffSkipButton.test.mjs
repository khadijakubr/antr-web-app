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

function makeEntry(overrides = {}) {
  return {
    id: 'entry-1',
    displayNumber: 'A-104',
    name: 'Raka',
    partySize: 2,
    status: 'DIPANGGIL',
    createdAt: '2026-12-16T05:45:00.000Z',
    arriveDeadlineAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    ...overrides,
  }
}

function renderRow(entry) {
  return renderToStaticMarkup(
    React.createElement(StaffQueueTables, {
      queueEntries: [entry],
      diningEntries: [],
      status: 'ready',
    }),
  )
}

function skipButtonTag(html) {
  return html.match(/<button[^>]*>Lewati pelanggan<\/button>/)?.[0] ?? ''
}

test('tombol Lewati pelanggan nonaktif abu-abu sebelum tenggat + keterangan', () => {
  const html = renderRow(makeEntry())
  const button = skipButtonTag(html)

  assert.ok(button, 'tombol Lewati pelanggan dirender')
  assert.match(button, /\sdisabled=""/)
  assert.doesNotMatch(button, /bg-\[#E53935\]/)
  assert.match(button, /bg-slate-100/)
  assert.match(html, /Aktif setelah hitung mundur selesai/)
})

test('tombol Lewati pelanggan aktif merah setelah tenggat tanpa keterangan', () => {
  const html = renderRow(
    makeEntry({
      arriveDeadlineAt: new Date(Date.now() - 60 * 1000).toISOString(),
    }),
  )
  const button = skipButtonTag(html)

  assert.ok(button)
  assert.doesNotMatch(button, /\sdisabled=""/)
  assert.match(button, /bg-\[#E53935\]/)
  assert.doesNotMatch(html, /Aktif setelah hitung mundur selesai/)
})

test('tombol Lewati pelanggan tidak tampil untuk status selain DIPANGGIL', () => {
  const html = renderRow(makeEntry({ status: 'TERKONFIRMASI' }))

  assert.doesNotMatch(html, /Lewati pelanggan/)
  assert.doesNotMatch(html, /Aktif setelah hitung mundur selesai/)
})
