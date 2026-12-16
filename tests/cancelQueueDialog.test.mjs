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
const { default: CancelQueueDialog } = await vite.ssrLoadModule(
  '/src/components/customer/CancelQueueDialog.jsx',
)

after(async () => {
  await vite.close()
})

test('dialog batal memakai judul dan label tombol yang disepakati', () => {
  const html = renderToStaticMarkup(
    React.createElement(CancelQueueDialog, { displayNumber: 'A-12' }),
  )

  assert.match(html, /Batalkan antrean\?/)
  assert.match(html, />Ya, batalkan</)
  assert.match(html, />Tidak, tetap antre</)
  assert.doesNotMatch(html, />Kembali</)
  assert.doesNotMatch(html, />Ya, batalkan antrean</)
})
