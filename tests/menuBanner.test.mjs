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
const { default: MenuBanner } = await vite.ssrLoadModule(
  '/src/components/customer/MenuBanner.jsx',
)

after(async () => {
  await vite.close()
})

test('banner Menu menampilkan identitas Salted dan pesan pembuka', () => {
  const html = renderToStaticMarkup(React.createElement(MenuBanner))

  assert.match(html, /data-menu-banner/)
  assert.match(html, /aria-label="Banner Salted"/)
  assert.match(html, /Salted Bakery/)
  assert.match(html, /Pastry hangat untuk menemanimu\./)
})

test('banner Menu tidak berisi tombol atau tautan yang mengganggu keranjang', () => {
  const html = renderToStaticMarkup(React.createElement(MenuBanner))

  assert.doesNotMatch(html, /<button|<a\s/)
})
