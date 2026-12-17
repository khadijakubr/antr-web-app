// Data menu pelanggan dari tabel menu_items (restoran Salted).

export const MENU_CATEGORY_ORDER = ['pastry', 'dessert', 'minuman']

export const MENU_CATEGORY_LABELS = {
  pastry: 'Pastry',
  dessert: 'Dessert',
  minuman: 'Minuman',
}

export function normalizeMenuItem(row) {
  if (!row) return null

  return {
    id: row.id,
    name: row.name ?? '',
    description: row.description ?? '',
    price: Number(row.price ?? 0),
    imageUrl: row.image_url ?? null,
    category: row.category ?? '',
    isAvailable: Boolean(row.is_available),
    sortOrder: Number(row.sort_order ?? 0),
  }
}

// Item habis tetap tampil di menu, tetapi tidak boleh ditambahkan.
export function canAddMenuItem(item) {
  return Boolean(item?.isAvailable)
}

export function formatRupiah(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount < 0) return 'Rp0'
  const digits = String(Math.trunc(amount)).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    '.',
  )
  return `Rp${digits}`
}

// Format harga dengan spasi setelah Rp untuk kartu keranjang.
export function formatRupiahSpaced(value) {
  return formatRupiah(value).replace(/^Rp/, 'Rp ')
}

export function groupMenuItems(items = []) {
  const byCategory = new Map()

  for (const item of items) {
    const key = item?.category || 'lainnya'
    if (!byCategory.has(key)) byCategory.set(key, [])
    byCategory.get(key).push(item)
  }

  const orderedCategories = [
    ...MENU_CATEGORY_ORDER.filter((category) => byCategory.has(category)),
    ...[...byCategory.keys()].filter(
      (category) => !MENU_CATEGORY_ORDER.includes(category),
    ),
  ]

  return orderedCategories.map((category) => ({
    category,
    label: MENU_CATEGORY_LABELS[category] ?? category,
    items: byCategory.get(category),
  }))
}

export async function fetchMenuItems(client) {
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.')
  }

  const { data, error } = await client
    .from('menu_items')
    .select(
      'id, name, description, price, image_url, category, is_available, sort_order, restaurants!inner(slug)',
    )
    .eq('restaurants.slug', 'salted')
    .order('sort_order', { ascending: true })

  if (error) {
    throw new Error(error.message || 'Gagal memuat menu')
  }

  return (data ?? []).map(normalizeMenuItem).filter(Boolean)
}
