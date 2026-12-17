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
