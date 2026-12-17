import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
})
const { default: SubmittedOrderCard } = await vite.ssrLoadModule(
  '/src/components/customer/SubmittedOrderCard.jsx',
)

after(async () => {
  await vite.close()
})

const ORDER = {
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
}

test('kartu pesanan terkirim menampilkan status, item, catatan, total, dan tombol Kembali ke Menu', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(SubmittedOrderCard, { order: ORDER }),
    ),
  )

  assert.match(html, /Terkirim/)
  assert.match(html, /3× Butter Croissant/)
  assert.match(html, /1× Iced Americano/)
  assert.match(html, /Tanpa gula/)
  assert.match(html, /Rp96\.000/)
  assert.match(html, /Total harga/)
  assert.match(html, /Rp124\.000/)
  assert.match(html, /Bayar di kasir/)
  assert.match(html, /href="\/r\/salted\/menu"/)
  assert.match(html, /Kembali ke Menu/)
  assert.doesNotMatch(html, /aria-label="Hapus /)
})
