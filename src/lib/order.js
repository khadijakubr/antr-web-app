// Pengiriman pesanan pelanggan ke server (harga & total dihitung server).

export function toOrderItemsPayload(items = []) {
  if (!Array.isArray(items)) return []
  return items.map((line) => ({
    menu_item_id: line.menuItemId,
    qty: line.quantity,
    note: line.note ?? '',
  }))
}

export async function submitOrder(client, entryId, items = []) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Keranjang masih kosong')
  }

  const { error } = await client.rpc('replace_order_items', {
    p_queue_entry_id: entryId,
    p_items: toOrderItemsPayload(items),
    p_note: null,
  })
  if (error) {
    throw new Error(error.message || 'Gagal mengirim pesanan')
  }
  return true
}

// Bentuk pesanan tersimpan dari server untuk layar pelanggan.
export function normalizeSubmittedOrder(row) {
  if (!row) return null
  const rawItems = Array.isArray(row.order_items) ? row.order_items : []
  const items = rawItems.map((item) => {
    const menu = Array.isArray(item.menu_items)
      ? item.menu_items[0]
      : item.menu_items
    return {
      menuItemId: menu?.id ?? item.menu_item_id ?? '',
      name: menu?.name ?? '',
      qty: Number(item.qty ?? 0),
      note: item.note ?? '',
      priceSnapshot: Number(item.price_snapshot ?? 0),
    }
  })

  if (items.length === 0) return null
  return {
    note: row.note ?? '',
    total: Number(row.total ?? 0),
    items,
  }
}

export async function fetchSubmittedOrder(client, entryId) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }
  if (!entryId) throw new Error('ID antrean tidak ditemukan')

  const { data, error } = await client
    .from('orders')
    .select(
      'total, note, order_items(qty, note, price_snapshot, menu_items(id, name))',
    )
    .eq('queue_entry_id', entryId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Gagal memuat pesanan')
  }
  return normalizeSubmittedOrder(data)
}
