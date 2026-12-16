import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeWhatsApp,
  stepPartySize,
  validateName,
  validatePartySize,
  validateRegistration,
  validateWhatsApp,
} from '../src/lib/validation.js'

test('validateName menolak nama kosong atau spasi saja', () => {
  assert.equal(validateName(''), 'Nama wajib diisi')
  assert.equal(validateName('   '), 'Nama wajib diisi')
})

test('validateName menolak nama lebih dari 60 karakter', () => {
  assert.equal(validateName('a'.repeat(61)), 'Nama maksimal 60 karakter')
  assert.equal(validateName('a'.repeat(60)), '')
})

test('validateName menerima nama biasa', () => {
  assert.equal(validateName('Raka'), '')
})

test('validatePartySize hanya menerima bilangan bulat 1 sampai 10', () => {
  assert.equal(validatePartySize(1), '')
  assert.equal(validatePartySize(10), '')
  assert.equal(validatePartySize(0), 'Jumlah orang harus 1–10')
  assert.equal(validatePartySize(11), 'Jumlah orang harus 1–10')
  assert.equal(validatePartySize(2.5), 'Jumlah orang harus 1–10')
})

test('stepPartySize menggerakkan nilai dan berhenti di batas 1–10', () => {
  assert.equal(stepPartySize(1, 1), 2)
  assert.equal(stepPartySize(1, -1), 1)
  assert.equal(stepPartySize(10, 1), 10)
  assert.equal(stepPartySize(10, -1), 9)
})

test('normalizeWhatsApp membuang spasi dan tanda hubung', () => {
  assert.equal(normalizeWhatsApp('0812-3456-7890'), '081234567890')
  assert.equal(normalizeWhatsApp('+62 812-3456-7890'), '+6281234567890')
})

test('validateWhatsApp menerima format 08xx dan +62', () => {
  assert.equal(validateWhatsApp('081234567890'), '')
  assert.equal(validateWhatsApp('0812-3456-7890'), '')
  assert.equal(validateWhatsApp('+6281234567890'), '')
  assert.equal(validateWhatsApp('+62 812-3456-7890'), '')
})

test('validateWhatsApp menolak kosong, awalan salah, atau terlalu pendek', () => {
  assert.equal(validateWhatsApp(''), 'Nomor WhatsApp wajib diisi')
  assert.equal(
    validateWhatsApp('6281234567890'),
    'Nomor WhatsApp harus diawali 08 atau +62',
  )
  assert.equal(
    validateWhatsApp('0812'),
    'Format nomor WhatsApp tidak valid (contoh: 081234567890 atau +6281234567890)',
  )
  assert.equal(
    validateWhatsApp('+62812'),
    'Format nomor WhatsApp tidak valid (contoh: 081234567890 atau +6281234567890)',
  )
})

test('validateRegistration mengembalikan error per field dan nilai bersih', () => {
  const invalid = validateRegistration({
    name: '  Raka  ',
    partySize: 2,
    phone: '123',
  })
  assert.equal(invalid.valid, false)
  assert.equal(invalid.errors.name, '')
  assert.equal(invalid.errors.partySize, '')
  assert.match(invalid.errors.phone, /harus diawali 08 atau \+62/)

  const valid = validateRegistration({
    name: '  Raka  ',
    partySize: 2,
    phone: '+62 812-3456-7890',
  })
  assert.equal(valid.valid, true)
  assert.deepEqual(valid.errors, { name: '', partySize: '', phone: '' })
  assert.deepEqual(valid.values, {
    name: 'Raka',
    partySize: 2,
    phone: '+6281234567890',
  })
})
