import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchSubmittedOrder,
  normalizeSubmittedOrder,
  submitOrder,
} from '../src/lib/order.js'

const ITEMS = [
  {
    menuItemId: 'menu-1',
    name: 'Butter Croissant',
    price: 32000,
    quantity: 3,
    note: 'Tanpa gula',
    imageUrl: null,
    category: 'pastry',
  },
  {
    menuItemId: 'menu-2',
    name: 'Iced Americano',
    price: 28000,
    quantity: 1,
    note: '',
    imageUrl: null,
    category: 'minuman',
  },
]

test('submitOrder mengirim jumlah dan catatan item ke RPC replace_order_items', async () => {
  const rpcCalls = []
  const client = {
    async rpc(name, params) {
      rpcCalls.push({ name, params })
      return { data: null, error: null }
    },
  }

  const result = await submitOrder(client, 'entry-1', ITEMS)

  assert.equal(result, true)
  assert.deepEqual(rpcCalls, [
    {
      name: 'replace_order_items',
      params: {
        p_queue_entry_id: 'entry-1',
        p_note: null,
        p_items: [
          { menu_item_id: 'menu-1', qty: 3, note: 'Tanpa gula' },
          { menu_item_id: 'menu-2', qty: 1, note: '' },
        ],
      },
    },
  ])
})

test('submitOrder menolak input kosong sebelum memanggil server', async () => {
  await assert.rejects(() => submitOrder(null, 'entry-1', ITEMS), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => submitOrder({}, '', ITEMS), /ID antrean tidak ditemukan/)
  await assert.rejects(() => submitOrder({}, 'entry-1', []), /Keranjang masih kosong/)
  await assert.rejects(() => submitOrder({}, 'entry-1', null), /Keranjang masih kosong/)
})

test('submitOrder meneruskan penolakan server saat item habis', async () => {
  const client = {
    async rpc() {
      return {
        data: null,
        error: { message: 'Menu Almond Croissant sedang habis' },
      }
    },
  }

  await assert.rejects(
    () => submitOrder(client, 'entry-1', ITEMS),
    /Menu Almond Croissant sedang habis/,
  )
})

function orderClient(response) {
  const calls = []
  return {
    calls,
    from(table) {
      calls.push(['from', table])
      return {
        select(columns) {
          calls.push(['select', columns])
          return {
            eq(column, value) {
              calls.push(['eq', column, value])
              return {
                async maybeSingle() {
                  return response
                },
              }
            },
          }
        },
      }
    },
  }
}

test('normalizeSubmittedOrder memetakan item, jumlah, catatan, dan total', () => {
  const order = normalizeSubmittedOrder({
    total: 124000,
    note: null,
    order_items: [
      {
        qty: 3,
        note: 'Tanpa gula',
        price_snapshot: 32000,
        menu_items: { id: 'menu-1', name: 'Butter Croissant' },
      },
      {
        qty: 1,
        note: null,
        price_snapshot: 28000,
        menu_items: { id: 'menu-2', name: 'Iced Americano' },
      },
    ],
  })

  assert.deepEqual(order, {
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
  })
  assert.equal(normalizeSubmittedOrder(null), null)
  assert.equal(
    normalizeSubmittedOrder({ total: 0, order_items: [] }),
    null,
    'pesanan kosong dianggap belum ada',
  )
})

test('fetchSubmittedOrder mengambil pesanan milik antrean dari server', async () => {
  const client = orderClient({
    data: {
      total: 64000,
      note: null,
      order_items: [
        {
          qty: 2,
          note: 'Tanpa gula',
          price_snapshot: 32000,
          menu_items: { id: 'menu-1', name: 'Butter Croissant' },
        },
      ],
    },
    error: null,
  })

  const order = await fetchSubmittedOrder(client, 'entry-1')

  assert.equal(order.total, 64000)
  assert.equal(order.items[0].name, 'Butter Croissant')
  assert.deepEqual(client.calls[0], ['from', 'orders'])
  assert.match(client.calls[1][1], /order_items\(/)
  assert.match(client.calls[1][1], /menu_items\(id, name\)/)
  assert.deepEqual(client.calls[2], ['eq', 'queue_entry_id', 'entry-1'])
})

test('fetchSubmittedOrder mengembalikan null bila belum ada pesanan terkirim', async () => {
  assert.equal(
    await fetchSubmittedOrder(orderClient({ data: null, error: null }), 'entry-1'),
    null,
  )
  await assert.rejects(() => fetchSubmittedOrder(null, 'entry-1'), /Supabase belum dikonfigurasi/)
  await assert.rejects(() => fetchSubmittedOrder({}, ''), /ID antrean tidak ditemukan/)
  await assert.rejects(
    () =>
      fetchSubmittedOrder(
        orderClient({ data: null, error: { message: 'gagal ambil pesanan' } }),
        'entry-1',
      ),
    /gagal ambil pesanan/,
  )
})
