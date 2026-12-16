import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_ITEM_QUANTITY,
  MIN_ITEM_QUANTITY,
  cartLineTotal,
  createCartLine,
  stepQuantity,
} from '../src/lib/cart.js'

const item = {
  id: 'menu-1',
  name: 'Kouign-Amann',
  description: 'Pastri berlapis mentega.',
  price: 45000,
  imageUrl: null,
  category: 'pastry',
  isAvailable: true,
}

test('stepQuantity membatasi jumlah 1 sampai 30', () => {
  assert.equal(MIN_ITEM_QUANTITY, 1)
  assert.equal(MAX_ITEM_QUANTITY, 30)
  assert.equal(stepQuantity(1, 1), 2)
  assert.equal(stepQuantity(1, -1), 1)
  assert.equal(stepQuantity(30, 1), 30)
  assert.equal(stepQuantity(29, 1), 30)
  assert.equal(stepQuantity('2', 1), 3)
  assert.equal(stepQuantity('bukan-angka', 1), 1)
})

test('createCartLine menyimpan item, jumlah, catatan bersih, dan total', () => {
  const line = createCartLine(item, 3, '  Bungkus terpisah  ')

  assert.deepEqual(line, {
    menuItemId: 'menu-1',
    name: 'Kouign-Amann',
    price: 45000,
    imageUrl: null,
    category: 'pastry',
    quantity: 3,
    note: 'Bungkus terpisah',
  })
  assert.equal(cartLineTotal(line), 135000)
  assert.equal(cartLineTotal({ price: 28000, quantity: 2 }), 56000)
})

test('createCartLine menolak item habis, item kosong, dan jumlah di luar batas', () => {
  assert.throws(
    () => createCartLine({ ...item, isAvailable: false }, 1, ''),
    /sedang habis/,
  )
  assert.throws(() => createCartLine(null, 1, ''), /Item menu tidak ditemukan/)
  assert.throws(() => createCartLine(item, 0, ''), /Jumlah item tidak valid/)
  assert.throws(() => createCartLine(item, 31, ''), /Jumlah item tidak valid/)
  assert.throws(() => createCartLine(item, 1.5, ''), /Jumlah item tidak valid/)
})

test('createCartLine mengosongkan catatan yang tidak diisi', () => {
  const line = createCartLine(item, 1)
  assert.equal(line.note, '')
})
