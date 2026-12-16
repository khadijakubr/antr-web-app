// Aturan keranjang pelanggan yang dipakai bersama oleh UI dan penyimpanan.

export const MIN_ITEM_QUANTITY = 1
export const MAX_ITEM_QUANTITY = 30

export function stepQuantity(current, delta) {
  const value = Number(current)
  const base = Number.isFinite(value) ? Math.trunc(value) : MIN_ITEM_QUANTITY
  if (!Number.isFinite(value)) return MIN_ITEM_QUANTITY
  const next = base + Number(delta || 0)
  return Math.min(MAX_ITEM_QUANTITY, Math.max(MIN_ITEM_QUANTITY, next))
}

export function cartLineTotal(line) {
  const price = Number(line?.price ?? 0)
  const quantity = Number(line?.quantity ?? 0)
  if (!Number.isFinite(price) || !Number.isFinite(quantity)) return 0
  return Math.max(0, Math.trunc(price)) * Math.max(0, Math.trunc(quantity))
}

// Bentuk satu baris keranjang dari item menu + pilihan pelanggan.
export function createCartLine(item, quantity, note = '') {
  if (!item?.id) throw new Error('Item menu tidak ditemukan')
  if (!item.isAvailable) throw new Error(`${item.name} sedang habis`)

  const qty = Number(quantity)
  if (
    !Number.isInteger(qty) ||
    qty < MIN_ITEM_QUANTITY ||
    qty > MAX_ITEM_QUANTITY
  ) {
    throw new Error('Jumlah item tidak valid')
  }

  return {
    menuItemId: item.id,
    name: item.name,
    price: Math.max(0, Math.trunc(Number(item.price ?? 0))),
    imageUrl: item.imageUrl ?? null,
    category: item.category ?? '',
    quantity: qty,
    note: String(note ?? '').trim(),
  }
}
