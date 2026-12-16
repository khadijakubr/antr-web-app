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
const { default: TableReadyPopup } = await vite.ssrLoadModule(
  '/src/components/customer/TableReadyPopup.jsx',
)

after(async () => {
  await vite.close()
})

test('pop-up meja siap ringkas: judul, nomor besar, satu instruksi, hitung mundur', () => {
  const deadline = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  const html = renderToStaticMarkup(
    React.createElement(TableReadyPopup, {
      info: { displayNumber: 'A-104', arriveDeadlineAt: deadline },
    }),
  )

  assert.match(html, /role="dialog"/)
  assert.match(html, />Meja Siap!</)
  assert.match(html, />#A-104</)
  assert.equal(html.match(/Tunjukkan layar ini ke pelayan/g)?.length, 1)
  assert.equal(html.match(/Meja Siap/g)?.length, 1)
  assert.match(html, /role="timer"/)
  assert.match(html, /\d{2}:\d{2}/)
  assert.doesNotMatch(html, /Giliran|Konfirmasi|Batalkan/i)
})
