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

test('sel pesanan staf menampilkan jumlah total item', () => {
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

  assert.match(html, />4 item</)
  assert.match(html, /data-staff-order-count="4"/)
  assert.doesNotMatch(html, /Butter Croissant|Iced Americano|Tanpa gula|Total/)
})

test('sel pesanan staf menampilkan satu item untuk satu porsi', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffOrderCell, {
      order: {
        note: '',
        total: 28000,
        items: [{ menuItemId: 'menu-2', name: 'Iced Americano', qty: 1, note: '' }],
      },
    }),
  )

  assert.match(html, />1 item</)
})

test('sel pesanan staf menampilkan tanda strip saat belum ada pesanan', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffOrderCell, {
      order: { note: '', total: 0, items: [] },
    }),
  )
  assert.match(html, />—</)
  assert.doesNotMatch(html, /item|Total/)
})
