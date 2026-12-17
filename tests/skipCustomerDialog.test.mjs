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
const { default: SkipCustomerDialog } = await vite.ssrLoadModule(
  '/src/components/staff/SkipCustomerDialog.jsx',
)

after(async () => {
  await vite.close()
})

test('dialog lewati menyebut nomor dan nama yang sama dengan baris', () => {
  const html = renderToStaticMarkup(
    React.createElement(SkipCustomerDialog, {
      entry: { displayNumber: 'A-104', name: 'Raka' },
    }),
  )

  assert.match(html, /role="dialog"/)
  assert.match(html, />Lewati A-104 · Raka\?</)
  assert.match(html, />Ya, lewati</)
  assert.match(html, />Batal</)
})

test('dialog lewati mengikuti nomor dan nama entri lain', () => {
  const html = renderToStaticMarkup(
    React.createElement(SkipCustomerDialog, {
      entry: { displayNumber: 'A-117', name: 'Sari' },
    }),
  )

  assert.match(html, />Lewati A-117 · Sari\?</)
  assert.doesNotMatch(html, /Raka|A-104/)
})
