import test from 'node:test'
import assert from 'node:assert/strict'
import { lockBodyScroll } from '../src/lib/scrollLock.js'

test('lockBodyScroll bersarang: kunci baru dilepas setelah semua modal tutup', () => {
  const previousDocument = globalThis.document
  const doc = { body: { style: { overflow: 'auto' } } }
  globalThis.document = doc

  try {
    const unlockOuter = lockBodyScroll()
    assert.equal(doc.body.style.overflow, 'hidden')

    const unlockInner = lockBodyScroll()
    unlockOuter()
    assert.equal(doc.body.style.overflow, 'hidden')

    // Melepas dua kali tidak boleh mengurangi hitungan dua kali.
    unlockOuter()
    assert.equal(doc.body.style.overflow, 'hidden')

    unlockInner()
    assert.equal(doc.body.style.overflow, 'auto')
    unlockInner()
    assert.equal(doc.body.style.overflow, 'auto')
  } finally {
    globalThis.document = previousDocument
  }
})

test('lockBodyScroll aman saat document tidak tersedia', () => {
  const previousDocument = globalThis.document
  delete globalThis.document
  try {
    const unlock = lockBodyScroll()
    assert.doesNotThrow(() => unlock())
  } finally {
    globalThis.document = previousDocument
  }
})
