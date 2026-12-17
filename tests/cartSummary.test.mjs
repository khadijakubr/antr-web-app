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
const { default: CartSummary } = await vite.ssrLoadModule(
  '/src/components/customer/CartSummary.jsx',
)

after(async () => {
  await vite.close()
})

test('ringkasan keranjang menampilkan total harga dan tulisan Bayar di kasir', () => {
  const html = renderToStaticMarkup(
    React.createElement(CartSummary, { total: 174000 }),
  )

  assert.match(html, /Total harga/)
  assert.match(html, /Rp174\.000/)
  assert.match(html, /Bayar di kasir/)
})
