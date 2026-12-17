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
const { default: StaffDetailPanel } = await vite.ssrLoadModule(
  '/src/components/staff/StaffDetailPanel.jsx',
)

after(async () => {
  await vite.close()
})

const ENTRY = {
  id: 'entry-1',
  displayNumber: 'A-104',
  name: 'Raka',
  partySize: 4,
  phone: '081234567890',
  status: 'MENUNGGU',
}

test('panel detail menampilkan keadaan kosong saat belum ada pelanggan dipilih', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffDetailPanel, { entry: null }),
  )

  assert.match(html, /Detail Pelanggan/)
  assert.match(html, />Pilih pelanggan untuk melihat detail</)
  assert.doesNotMatch(html, /Nomor ponsel/)
})

test('panel detail menampilkan nama, jumlah orang, nomor ponsel, dan status pelanggan', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffDetailPanel, { entry: ENTRY }),
  )

  assert.match(html, /Detail Pelanggan/)
  assert.match(html, /A-104/)
  assert.match(html, /Raka/)
  assert.match(html, /4 orang/)
  assert.match(html, /081234567890/)
  assert.match(html, /Menunggu/)
  assert.match(html, /Nomor ponsel/)
  assert.doesNotMatch(html, /Pilih pelanggan untuk melihat detail/)
})

test('panel detail menampilkan isi pesanan, catatan, total, dan Bayar di kasir', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffDetailPanel, {
      entry: {
        ...ENTRY,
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
      },
    }),
  )

  assert.match(html, /3×<\/span> Butter Croissant/)
  assert.match(html, /1×<\/span> Iced Americano/)
  assert.match(html, /Tanpa gula/)
  assert.match(html, /Rp124\.000/)
  assert.match(html, /Bayar di kasir/)
  assert.doesNotMatch(html, /Belum ada pesanan/)
})

test('panel detail menampilkan pesanan kosong bila pelanggan belum memesan', () => {
  const html = renderToStaticMarkup(
    React.createElement(StaffDetailPanel, {
      entry: { ...ENTRY, order: { note: '', total: 0, items: [] } },
    }),
  )

  assert.match(html, /Belum ada pesanan/)
  assert.doesNotMatch(html, /Bayar di kasir/)
})

test('panel detail berubah mengikuti pelanggan yang dipilih', () => {
  const first = renderToStaticMarkup(
    React.createElement(StaffDetailPanel, { entry: ENTRY }),
  )
  const second = renderToStaticMarkup(
    React.createElement(StaffDetailPanel, {
      entry: {
        ...ENTRY,
        id: 'entry-2',
        displayNumber: 'A-105',
        name: 'Sari',
        partySize: 2,
        phone: '081298765432',
        status: 'DIPANGGIL',
      },
    }),
  )

  assert.match(first, /Raka/)
  assert.match(second, /Sari/)
  assert.doesNotMatch(second, /Raka|A-104/)
  assert.match(second, /Dipanggil/)
})
