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
const { default: CartItemList } = await vite.ssrLoadModule(
  '/src/components/customer/CartItemList.jsx',
)

after(async () => {
  await vite.close()
})

const ITEMS = [
  {
    menuItemId: 'menu-1',
    name: 'Butter Croissant',
    price: 32000,
    imageUrl: null,
    category: 'pastry',
    quantity: 3,
    note: 'Bungkus terpisah',
  },
  {
    menuItemId: 'menu-2',
    name: 'Iced Americano',
    price: 28000,
    imageUrl: null,
    category: 'minuman',
    quantity: 1,
    note: '',
  },
]

test('daftar keranjang menampilkan nama, jumlah, dan catatan di bawah nama', () => {
  const html = renderToStaticMarkup(
    React.createElement(CartItemList, { items: ITEMS }),
  )

  assert.match(html, /Butter Croissant/)
  assert.match(html, /Iced Americano/)
  assert.match(html, />3x</)
  assert.match(html, />1x</)
  assert.match(html, /Bungkus terpisah/)
  assert.match(html, /Rp 96\.000/)
  assert.match(html, /Rp 28\.000/)

  const firstName = html.indexOf('Butter Croissant')
  const note = html.indexOf('Bungkus terpisah')
  assert.ok(note > firstName, 'catatan tampil setelah nama item')
  assert.equal(html.match(/Bungkus terpisah/g)?.length, 1)
  assert.doesNotMatch(html, /Catatan:/)
})

test('daftar keranjang meletakkan catatan tepat di bawah nama item', () => {
  const html = renderToStaticMarkup(
    React.createElement(CartItemList, { items: [ITEMS[0]] }),
  )

  const nameEnd = html.indexOf('Butter Croissant') + 'Butter Croissant'.length
  const between = html.slice(nameEnd, html.indexOf('Bungkus terpisah'))
  assert.match(between, /Catatan/)
  assert.ok(between.indexOf('Catatan') < between.length)
})

test('daftar keranjang aman untuk daftar kosong', () => {
  const html = renderToStaticMarkup(
    React.createElement(CartItemList, { items: [] }),
  )
  assert.doesNotMatch(html, /Butter Croissant/)
})

test('tampilan ringkas keranjang tidak menampilkan tombol ubah jumlah dan hapus', () => {
  const html = renderToStaticMarkup(
    React.createElement(CartItemList, { items: ITEMS }),
  )

  assert.doesNotMatch(html, /Kurangi jumlah/)
  assert.doesNotMatch(html, /Tambah jumlah/)
  assert.doesNotMatch(html, /Hapus/)
})

test('mode ubah menampilkan tombol ubah jumlah, hapus, dan harga baris', () => {
  const html = renderToStaticMarkup(
    React.createElement(CartItemList, { items: ITEMS, editable: true }),
  )

  assert.match(html, /aria-label="Kurangi jumlah Butter Croissant"/)
  assert.match(html, /aria-label="Tambah jumlah Butter Croissant"/)
  assert.match(html, /aria-label="Hapus Butter Croissant"/)
  assert.match(html, />Hapus</)
  assert.match(html, /Rp 96\.000/)
  assert.match(html, /Rp 28\.000/)
})

test('tombol kurangi nonaktif saat jumlah 1 dan tambah nonaktif saat 30', () => {
  const single = renderToStaticMarkup(
    React.createElement(CartItemList, { items: [ITEMS[1]], editable: true }),
  )
  assert.match(
    single,
    /<button[^>]*disabled=""[^>]*aria-label="Kurangi jumlah Iced Americano"|<button[^>]*aria-label="Kurangi jumlah Iced Americano"[^>]*disabled=""/,
  )

  const maxed = renderToStaticMarkup(
    React.createElement(CartItemList, {
      items: [{ ...ITEMS[1], quantity: 30 }],
      editable: true,
    }),
  )
  assert.match(
    maxed,
    /<button[^>]*disabled=""[^>]*aria-label="Tambah jumlah Iced Americano"|<button[^>]*aria-label="Tambah jumlah Iced Americano"[^>]*disabled=""/,
  )
})
