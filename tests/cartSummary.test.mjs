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

test('ringkasan keranjang menampilkan total, pajak resto, dan tulisan Bayar di kasir', () => {
  const html = renderToStaticMarkup(
    React.createElement(CartSummary, { total: 174000 }),
  )

  assert.match(html, /Total/)
  assert.match(html, /Rp 174\.000/)
  assert.match(html, /Termasuk pajak resto 10%/i)
  assert.match(html, /Bayar di kasir/)
})
