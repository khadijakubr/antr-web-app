import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CART_STORAGE_KEY,
  MAX_ITEM_QUANTITY,
  MIN_ITEM_QUANTITY,
  cartItemCount,
  cartLineTotal,
  cartTotal,
  createCartLine,
  readCart,
  removeCartLine,
  saveCart,
  stepQuantity,
  updateCartLineQuantity,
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

function fakeStorage(initial = {}) {
  const values = { ...initial }
  return {
    getItem(key) {
      return Object.hasOwn(values, key) ? values[key] : null
    },
    setItem(key, value) {
      values[key] = String(value)
    },
    removeItem(key) {
      delete values[key]
    },
  }
}

test('saveCart menyimpan ke localStorage dan readCart membacanya kembali', () => {
  const storage = fakeStorage()
  const lines = [
    createCartLine(item, 2, 'Bungkus terpisah'),
    createCartLine(
      {
        ...item,
        id: 'menu-7',
        name: 'Iced Americano',
        price: 28000,
        category: 'minuman',
      },
      1,
    ),
  ]

  assert.equal(saveCart(lines, storage), true)
  assert.equal(storage.getItem(CART_STORAGE_KEY), JSON.stringify(lines))
  assert.deepEqual(readCart(storage), lines)
})

test('saveCart menghapus kunci saat keranjang kosong', () => {
  const storage = fakeStorage({ [CART_STORAGE_KEY]: '[]' })
  assert.equal(saveCart([], storage), true)
  assert.equal(storage.getItem(CART_STORAGE_KEY), null)
  assert.deepEqual(readCart(storage), [])
})

test('readCart aman untuk data rusak dan membuang baris tidak valid', () => {
  assert.deepEqual(readCart(null), [])
  assert.deepEqual(readCart(fakeStorage()), [])
  assert.deepEqual(
    readCart(fakeStorage({ [CART_STORAGE_KEY]: '{bukan json' })),
    [],
  )
  assert.deepEqual(
    readCart(fakeStorage({ [CART_STORAGE_KEY]: JSON.stringify({}) })),
    [],
  )

  const valid = createCartLine(item, 2, 'Tanpa gula')
  const rows = [
    valid,
    { ...valid, quantity: 0 },
    { ...valid, quantity: 31 },
    { ...valid, quantity: 1.5 },
    { ...valid, menuItemId: '' },
    { ...valid, name: '' },
    { ...valid, price: -1 },
    null,
    'rusak',
  ]
  assert.deepEqual(
    readCart(fakeStorage({ [CART_STORAGE_KEY]: JSON.stringify(rows) })),
    [valid],
  )
  assert.equal(
    saveCart(rows, fakeStorage()),
    true,
  )
})

test('saveCart mengembalikan false bila storage tidak tersedia', () => {
  assert.equal(saveCart([createCartLine(item, 1)], null), false)
})

test('cartItemCount menjumlahkan kuantitas semua baris', () => {
  assert.equal(cartItemCount([]), 0)
  assert.equal(cartItemCount(null), 0)
  assert.equal(
    cartItemCount([
      createCartLine(item, 2, ''),
      createCartLine({ ...item, id: 'menu-7' }, 3, ''),
    ]),
    5,
  )
  assert.equal(cartItemCount([{ quantity: 'bukan-angka' }, { quantity: 2 }]), 2)
})

test('cartTotal menjumlahkan harga × jumlah semua baris', () => {
  const lines = [
    createCartLine(item, 2, ''), // 90.000
    createCartLine({ ...item, id: 'menu-7', price: 28000 }, 3, ''), // 84.000
  ]

  assert.equal(cartTotal(lines), 174000)
  assert.equal(cartTotal([]), 0)
  assert.equal(cartTotal(null), 0)
  assert.equal(cartTotal([{ price: 'rusak', quantity: 2 }]), 0)
})

test('updateCartLineQuantity mengubah jumlah baris dan berhenti di batas 1–30', () => {
  const lines = [
    createCartLine(item, 2, 'Tanpa gula'),
    createCartLine({ ...item, id: 'menu-7', price: 28000 }, 5, ''),
  ]

  const increased = updateCartLineQuantity(lines, 0, 1)
  assert.equal(increased[0].quantity, 3)
  assert.equal(increased[0].note, 'Tanpa gula')
  assert.equal(increased[1].quantity, 5)
  assert.notEqual(increased, lines)
  assert.equal(lines[0].quantity, 2, 'array lama tidak dimutasi')

  assert.equal(updateCartLineQuantity(lines, 0, -5)[0].quantity, 1)
  assert.equal(updateCartLineQuantity(lines, 1, 99)[1].quantity, 30)
  assert.equal(updateCartLineQuantity(lines, 9, 1), lines)
  assert.deepEqual(updateCartLineQuantity(null, 0, 1), [])
})

test('removeCartLine menghapus baris berdasarkan posisinya tanpa mengubah array lama', () => {
  const lines = [
    createCartLine(item, 1, ''),
    createCartLine({ ...item, id: 'menu-7', price: 28000 }, 2, ''),
    createCartLine({ ...item, id: 'menu-8', price: 32000 }, 1, ''),
  ]

  const removed = removeCartLine(lines, 1)
  assert.deepEqual(
    removed.map((line) => line.menuItemId),
    ['menu-1', 'menu-8'],
  )
  assert.equal(lines.length, 3)
  assert.equal(removeCartLine(lines, 9), lines)
  assert.deepEqual(removeCartLine(null, 0), [])
})
