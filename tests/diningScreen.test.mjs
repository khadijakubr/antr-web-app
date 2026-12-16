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
const { default: DiningScreen } = await vite.ssrLoadModule(
  '/src/components/customer/DiningScreen.jsx',
)

after(async () => {
  await vite.close()
})

test('layar selamat makan memuat ringkasan kosong, bayar di kasir, dan tombol beranda', () => {
  const html = renderToStaticMarkup(
    React.createElement(DiningScreen, {
      info: { displayNumber: 'A-12' },
      onBackHome: () => {},
    }),
  )

  assert.match(html, />Selamat makan</)
  assert.match(html, /Ringkasan Pesanan/i)
  assert.match(html, /Belum ada pesanan/)
  assert.match(html, />Bayar di kasir</)
  assert.match(html, />Kembali ke Beranda</)
  assert.match(html, /#A-12/)
})
