import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MENU_CATEGORY_ORDER,
  canAddMenuItem,
  fetchMenuItems,
  formatRupiah,
  formatRupiahSpaced,
  groupMenuItems,
  normalizeMenuItem,
} from '../src/lib/menu.js'

test('normalizeMenuItem memetakan kolom menu_items', () => {
  assert.deepEqual(
    normalizeMenuItem({
      id: 'menu-1',
      name: 'Kouign-Amann',
      description: 'Pastri berlapis mentega.',
      price: 45000,
      image_url: null,
      category: 'pastry',
      is_available: true,
      sort_order: 1,
    }),
    {
      id: 'menu-1',
      name: 'Kouign-Amann',
      description: 'Pastri berlapis mentega.',
      price: 45000,
      imageUrl: null,
      category: 'pastry',
      isAvailable: true,
      sortOrder: 1,
    },
  )
})

test('normalizeMenuItem menangani deskripsi kosong dan item habis', () => {
  const item = normalizeMenuItem({
    id: 'menu-4',
    name: 'Almond Croissant',
    description: null,
    price: 38000,
    image_url: null,
    category: 'pastry',
    is_available: false,
    sort_order: 4,
  })

  assert.equal(item.description, '')
  assert.equal(item.imageUrl, null)
  assert.equal(item.isAvailable, false)
  assert.equal(canAddMenuItem(item), false)
  assert.equal(
    canAddMenuItem({ ...item, isAvailable: true }),
    true,
  )
})

test('formatRupiah memakai pemisah ribuan titik', () => {
  assert.equal(formatRupiah(45000), 'Rp45.000')
  assert.equal(formatRupiah(28000), 'Rp28.000')
  assert.equal(formatRupiah(0), 'Rp0')
  assert.equal(formatRupiah('bukan-angka'), 'Rp0')
})

test('formatRupiahSpaced memberi spasi setelah Rp untuk kartu keranjang', () => {
  assert.equal(formatRupiahSpaced(45000), 'Rp 45.000')
  assert.equal(formatRupiahSpaced(0), 'Rp 0')
  assert.equal(formatRupiahSpaced('bukan-angka'), 'Rp 0')
})

test('groupMenuItems mengikuti urutan kategori dan mempertahankan urutan item', () => {
  const items = [
    normalizeMenuItem({
      id: 'm7',
      name: 'Iced Americano',
      description: '',
      price: 28000,
      category: 'minuman',
      is_available: true,
      sort_order: 7,
    }),
    normalizeMenuItem({
      id: 'm1',
      name: 'Kouign-Amann',
      description: '',
      price: 45000,
      category: 'pastry',
      is_available: true,
      sort_order: 1,
    }),
    normalizeMenuItem({
      id: 'm2',
      name: 'Chocolate Soufflé',
      description: '',
      price: 65000,
      category: 'dessert',
      is_available: true,
      sort_order: 2,
    }),
    normalizeMenuItem({
      id: 'm3',
      name: 'Butter Croissant',
      description: '',
      price: 32000,
      category: 'pastry',
      is_available: true,
      sort_order: 3,
    }),
  ]

  const groups = groupMenuItems(items)
  assert.deepEqual(
    groups.map((group) => group.category),
    MENU_CATEGORY_ORDER,
  )
  assert.deepEqual(
    groups.find((group) => group.category === 'pastry').items.map((item) => item.id),
    ['m1', 'm3'],
  )
  assert.equal(groupMenuItems([]).length, 0)
  assert.equal(
    groupMenuItems([{ ...items[0], category: 'pastry' }]).length,
    1,
  )
})

test('fetchMenuItems mengambil menu Salted terurut dari Supabase', async () => {
  const filters = []
  let selectedColumns = ''
  let ordering = null
  const client = {
    from(table) {
      assert.equal(table, 'menu_items')
      const builder = {
        select(columns) {
          selectedColumns = columns
          return builder
        },
        eq(column, value) {
          filters.push([column, value])
          return builder
        },
        order(column, options) {
          ordering = { column, options }
          return builder
        },
        then(resolve) {
          resolve({
            data: [
              {
                id: 'm1',
                name: 'Kouign-Amann',
                description: 'Pastri berlapis mentega.',
                price: 45000,
                image_url: null,
                category: 'pastry',
                is_available: true,
                sort_order: 1,
              },
              {
                id: 'm4',
                name: 'Almond Croissant',
                description: null,
                price: 38000,
                image_url: null,
                category: 'pastry',
                is_available: false,
                sort_order: 4,
              },
            ],
            error: null,
          })
        },
      }
      return builder
    },
  }

  const items = await fetchMenuItems(client)
  assert.match(selectedColumns, /restaurants!inner\(slug\)/)
  assert.deepEqual(filters, [['restaurants.slug', 'salted']])
  assert.deepEqual(ordering, { column: 'sort_order', options: { ascending: true } })
  assert.equal(items.length, 2)
  assert.equal(items[0].name, 'Kouign-Amann')
  assert.equal(items[1].isAvailable, false)
})

test('fetchMenuItems memberi pesan jelas untuk klien kosong atau error server', async () => {
  await assert.rejects(() => fetchMenuItems(null), /Supabase belum dikonfigurasi/)
  await assert.rejects(
    () =>
      fetchMenuItems({
        from() {
          return {
            select() {
              return this
            },
            eq() {
              return this
            },
            order() {
              return this
            },
            then(resolve) {
              resolve({ data: null, error: { message: 'Akses ditolak' } })
            },
          }
        },
      }),
    /Akses ditolak/,
  )
})
