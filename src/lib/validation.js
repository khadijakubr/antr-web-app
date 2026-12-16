export const PARTY_SIZE_MIN = 1
export const PARTY_SIZE_MAX = 10

const WHATSAPP_FORMAT_ERROR =
  'Format nomor WhatsApp tidak valid (contoh: 081234567890 atau +6281234567890)'

export function validateName(value) {
  const name = String(value ?? '').trim()
  if (!name) return 'Nama wajib diisi'
  if (name.length > 60) return 'Nama maksimal 60 karakter'
  return ''
}

export function validatePartySize(value) {
  const size = Number(value)
  if (
    !Number.isInteger(size) ||
    size < PARTY_SIZE_MIN ||
    size > PARTY_SIZE_MAX
  ) {
    return 'Jumlah orang harus 1–10'
  }
  return ''
}

// Rapikan spasi/tanda hubung agar format 0812-... dan +62 812-... diterima.
export function normalizeWhatsApp(value) {
  return String(value ?? '').replace(/[\s\-()]/g, '')
}

export function validateWhatsApp(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return 'Nomor WhatsApp wajib diisi'

  const phone = normalizeWhatsApp(raw)
  const startsWith08 = phone.startsWith('08')
  const startsWith62 = phone.startsWith('+62')

  if (!startsWith08 && !startsWith62) {
    return 'Nomor WhatsApp harus diawali 08 atau +62'
  }
  if (startsWith08 && !/^08\d{8,11}$/.test(phone)) {
    return WHATSAPP_FORMAT_ERROR
  }
  if (startsWith62 && !/^\+628\d{8,11}$/.test(phone)) {
    return WHATSAPP_FORMAT_ERROR
  }
  return ''
}

export function stepPartySize(current, delta) {
  const value = Number.isInteger(Number(current)) ? Number(current) : PARTY_SIZE_MIN
  const next = value + Number(delta || 0)
  return Math.min(PARTY_SIZE_MAX, Math.max(PARTY_SIZE_MIN, next))
}

// Validasi sekaligus bersihkan nilai yang siap dikirim ke join_queue.
export function validateRegistration(values = {}) {
  const errors = {
    name: validateName(values.name),
    partySize: validatePartySize(values.partySize),
    phone: validateWhatsApp(values.phone),
  }
  const valid = !errors.name && !errors.partySize && !errors.phone

  return {
    valid,
    errors,
    values: {
      name: String(values.name ?? '').trim(),
      partySize: Number(values.partySize),
      phone: normalizeWhatsApp(values.phone),
    },
  }
}
