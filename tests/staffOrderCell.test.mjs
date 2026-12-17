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
const { default: StaffOrderCell } = await vite.ssrLoadModule(
  '/src/components/staff/StaffOrderCell.jsx',
)

after(async () => {
  await vite.close()
})

test('sel pesanan staf menampilkan item, jumlah, catatan, dan total', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffOrderCell, {
      order: {
        note: '',
        total: 124000,
        items: [
          {
            menuItemId: 'menu-1',
            name: 'Butter Croissant',
            qty: 3,
            note: 'Tanpa gula',
            priceSnapshot: 32000,
          },
          {
            menuItemId: 'menu-2',
            name: 'Iced Americano',
            qty: 1,
            note: '',
            priceSnapshot: 28000,
          },
        ],
      },
    }),
  )

  assert.match(html, /3× Butter Croissant/)
  assert.match(html, /1× Iced Americano/)
  assert.match(html, /Tanpa gula/)
  assert.match(html, /Total Rp124\.000/)
})

test('sel pesanan staf menampilkan tanda strip saat belum ada pesanan', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffOrderCell, {
      order: { note: '', total: 0, items: [] },
    }),
  )
  assert.match(html, />—</)
  assert.doesNotMatch(html, /Total/)
})
