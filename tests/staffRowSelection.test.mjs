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

const ENTRY = {
  id: 'entry-1',
  displayNumber: 'A-104',
  name: 'Raka',
  partySize: 2,
  status: 'MENUNGGU',
  createdAt: '2026-12-17T05:45:00.000Z',
  arriveDeadlineAt: null,
  order: { note: '', total: 0, items: [] },
}

function renderTables(props = {}) {
  return renderToStaticMarkup(
    React.createElement(StaffQueueTables, {
      queueEntries: [ENTRY],
      diningEntries: [],
      status: 'ready',
      ...props,
    }),
  )
}

test('baris antrean dapat dipilih dan menandai baris terpilih', () => {
  const html = renderTables({ selectedEntryId: 'entry-1' })

  assert.match(html, /data-entry-row="entry-1"/)
  assert.match(html, /tabindex="0"/)
  assert.match(html, /data-selected="true"/)
})

test('baris sedang makan juga dapat dipilih', () => {
  const html = renderTables({
    queueEntries: [],
    diningEntries: [{ ...ENTRY, status: 'SEDANG_MAKAN' }],
    selectedEntryId: 'entry-1',
  })

  assert.match(html, /data-entry-row="entry-1"/)
  assert.match(html, /data-selected="true"/)
})
