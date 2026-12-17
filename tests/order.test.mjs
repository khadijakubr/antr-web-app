import test from 'node:test'
import assert from 'node:assert/strict'
import { submitOrder } from '../src/lib/order.js'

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
