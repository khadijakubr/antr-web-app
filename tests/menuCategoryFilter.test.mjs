import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import {
  MENU_FILTERS,
  filterMenuItems,
} from '../src/lib/menu.js'

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
})
const { default: MenuCategoryFilter } = await vite.ssrLoadModule(
  '/src/components/customer/MenuCategoryFilter.jsx',
)

after(async () => {
  await vite.close()
})

const ITEMS = [
  { id: 'm1', name: 'Kouign-Amann', category: 'pastry' },
  { id: 'm2', name: 'Chocolate Soufflé', category: 'dessert' },
  { id: 'm7', name: 'Iced Americano', category: 'minuman' },
]

test('opsi filter kategori berurutan Semua, Makanan, Minuman, Camilan', () => {
  assert.deepEqual(
    MENU_FILTERS.map((filter) => filter.label),
    ['Semua', 'Makanan', 'Minuman', 'Camilan'],
  )
})

test('filterMenuItems menyaring sesuai kategori tanpa mengubah urutan', () => {
  assert.deepEqual(filterMenuItems(ITEMS, 'all').map((item) => item.id), [
    'm1',
    'm2',
    'm7',
  ])
  assert.deepEqual(filterMenuItems(ITEMS, 'makanan').map((item) => item.id), [
    'm2',
  ])
  assert.deepEqual(filterMenuItems(ITEMS, 'minuman').map((item) => item.id), [
    'm7',
  ])
  assert.deepEqual(filterMenuItems(ITEMS, 'camilan').map((item) => item.id), [
    'm1',
  ])
  assert.deepEqual(
    filterMenuItems(ITEMS, 'tidak-dikenal').map((item) => item.id),
    ['m1', 'm2', 'm7'],
  )
  assert.deepEqual(filterMenuItems(null, 'minuman'), [])
})

test('dropdown filter menampilkan empat opsi dan nilai terpilih', () => {
  const html = renderToStaticMarkup(
    React.createElement(MenuCategoryFilter, {
      value: 'minuman',
      onChange: () => {},
    }),
  )

  assert.match(html, /data-menu-filter/)
  assert.match(html, /<option value="all"[^>]*>Semua<\/option>/)
  assert.match(html, /<option value="makanan"[^>]*>Makanan<\/option>/)
  assert.match(html, /<option value="minuman" selected="">Minuman<\/option>/)
  assert.match(html, /<option value="camilan"[^>]*>Camilan<\/option>/)
  assert.match(html, /Filter kategori menu/)
})
