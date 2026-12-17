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
const { default: OrderWarning } = await vite.ssrLoadModule(
  '/src/components/customer/OrderWarning.jsx',
)

after(async () => {
  await vite.close()
})

test('kotak peringatan sebelum kirim menampilkan pesan yang diminta', () => {
  const html = renderToStaticMarkup(React.createElement(OrderWarning))

  assert.match(html, /role="note"/)
  assert.match(html, /aria-label="Peringatan sebelum kirim"/)
  assert.match(
    html,
    /Pesanan tidak dapat diubah atau dibatalkan setelah dikirim\./,
  )
  assert.match(
    html,
    /Pesanan akan diteruskan ke dapur saat meja kamu dipanggil\./,
  )
  assert.match(html, /Pembayaran dilakukan di kasir\./)
})
