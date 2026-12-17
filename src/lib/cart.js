// Aturan keranjang pelanggan yang dipakai bersama oleh UI dan penyimpanan.

export const CART_STORAGE_KEY = 'antre:cart:salted'
export const MIN_ITEM_QUANTITY = 1
export const MAX_ITEM_QUANTITY = 30

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function normalizeStoredLine(value) {
  if (!value || typeof value !== 'object') return null

  const menuItemId = typeof value.menuItemId === 'string' ? value.menuItemId.trim() : ''
  const name = typeof value.name === 'string' ? value.name.trim() : ''
  const price = Number(value.price)
  const quantity = Number(value.quantity)

  if (
    !menuItemId ||
    !name ||
    !Number.isFinite(price) ||
    price < 0 ||
    !Number.isInteger(quantity) ||
    quantity < MIN_ITEM_QUANTITY ||
    quantity > MAX_ITEM_QUANTITY
  ) {
    return null
  }

  return {
    menuItemId,
    name,
    price: Math.trunc(price),
    imageUrl:
      typeof value.imageUrl === 'string' && value.imageUrl.trim()
        ? value.imageUrl
        : null,
    category: typeof value.category === 'string' ? value.category : '',
    quantity,
    note: typeof value.note === 'string' ? value.note.trim() : '',
  }
}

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

export function cartItemCount(items = []) {
  if (!Array.isArray(items)) return 0
  return items.reduce((total, line) => {
    const quantity = Number(line?.quantity)
    if (!Number.isFinite(quantity) || quantity <= 0) return total
    return total + Math.trunc(quantity)
  }, 0)
}

export function cartTotal(items = []) {
  if (!Array.isArray(items)) return 0
  return items.reduce((total, line) => total + cartLineTotal(line), 0)
}

// Ubah jumlah satu baris keranjang berdasarkan posisinya; batas 1–30.
export function updateCartLineQuantity(items = [], index, delta = 0) {
  if (!Array.isArray(items)) return []
  const position = Number(index)
  if (
    !Number.isInteger(position) ||
    position < 0 ||
    position >= items.length
  ) {
    return items
  }
  return items.map((line, i) =>
    i === position
      ? { ...line, quantity: stepQuantity(line.quantity, delta) }
      : line,
  )
}

export function removeCartLine(items = [], index) {
  if (!Array.isArray(items)) return []
  const position = Number(index)
  if (
    !Number.isInteger(position) ||
    position < 0 ||
    position >= items.length
  ) {
    return items
  }
  return items.filter((_, i) => i !== position)
}

export function readCart(storage = defaultStorage()) {
  if (!storage) return []

  let raw
  try {
    raw = storage.getItem(CART_STORAGE_KEY)
  } catch {
    return []
  }
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizeStoredLine).filter(Boolean)
  } catch {
    return []
  }
}

export function saveCart(items = [], storage = defaultStorage()) {
  if (!storage) return false

  const clean = (Array.isArray(items) ? items : [])
    .map(normalizeStoredLine)
    .filter(Boolean)

  try {
    if (clean.length === 0) {
      storage.removeItem(CART_STORAGE_KEY)
    } else {
      storage.setItem(CART_STORAGE_KEY, JSON.stringify(clean))
    }
    return true
  } catch {
    return false
  }
}
