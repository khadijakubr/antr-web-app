import { useEffect, useState } from 'react'
import {
  MAX_ITEM_QUANTITY,
  MIN_ITEM_QUANTITY,
  cartLineTotal,
  stepQuantity,
} from '../../lib/cart.js'
import { formatRupiah } from '../../lib/menu.js'

const NOTE_MAX_LENGTH = 120

const THUMBNAIL_STYLES = {
  pastry: 'from-amber-100 to-orange-50 text-amber-800',
  dessert: 'from-rose-100 to-pink-50 text-rose-800',
  minuman: 'from-sky-100 to-cyan-50 text-sky-800',
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function MinusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      className="h-4 w-4"
    >
      <path d="M5 12h14" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      className="h-4 w-4"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function SheetPhoto({ item }) {
  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={`Foto ${item.name}`}
        className="h-40 w-full rounded-2xl object-cover"
      />
    )
  }

  return (
    <div
      role="img"
      aria-label={`Foto ${item.name}`}
      className={`flex h-36 w-full items-center justify-center rounded-2xl bg-gradient-to-br text-5xl font-extrabold ${
        THUMBNAIL_STYLES[item.category] ?? 'from-slate-100 to-slate-50 text-brand-navy'
      }`}
    >
      {item.name.charAt(0).toUpperCase()}
    </div>
  )
}

function AddToCartSheet({ item, onClose, onAdd }) {
  const [quantity, setQuantity] = useState(MIN_ITEM_QUANTITY)
  const [note, setNote] = useState('')
  const total = cartLineTotal({ price: item.price, quantity })

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  function handleSubmit(event) {
    event.preventDefault()
    onAdd({ item, quantity, note })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Tutup lembar tambah"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-brand-navy/40"
      />

      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-to-cart-title"
        onSubmit={handleSubmit}
        className="relative max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-brand-ink shadow-[0_-12px_40px_rgba(27,37,89,0.22)]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200"
        />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="add-to-cart-title"
            className="text-lg font-extrabold tracking-tight text-brand-navy"
          >
            Tambah ke keranjang
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-brand-navy transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="mt-4">
          <SheetPhoto item={item} />
        </div>

        <div className="mt-4">
          <h3 className="text-xl font-extrabold leading-snug tracking-tight text-brand-navy">
            {item.name}
          </h3>
          {item.description && (
            <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
              {item.description}
            </p>
          )}
          <p className="mt-2 text-base font-bold text-brand-ink tabular-nums">
            {formatRupiah(item.price)}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
          <span className="text-sm font-semibold text-brand-navy">Jumlah</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQuantity((value) => stepQuantity(value, -1))}
              disabled={quantity <= MIN_ITEM_QUANTITY}
              aria-label="Kurangi jumlah"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-brand-navy transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
            >
              <MinusIcon />
            </button>
            <output
              aria-live="polite"
              aria-label="Jumlah item"
              className="min-w-7 text-center text-base font-bold text-brand-navy tabular-nums"
            >
              {quantity}
            </output>
            <button
              type="button"
              onClick={() => setQuantity((value) => stepQuantity(value, 1))}
              disabled={quantity >= MAX_ITEM_QUANTITY}
              aria-label="Tambah jumlah"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-brand-navy transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
            >
              <PlusIcon />
            </button>
          </div>
        </div>

        <label className="mt-4 block">
          <span className="text-sm font-semibold text-brand-navy">
            Catatan (opsional)
          </span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={NOTE_MAX_LENGTH}
            rows={2}
            placeholder="Contoh: bungkus terpisah"
            className="mt-2 w-full resize-none rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-brand-ink outline-none placeholder:text-slate-400 focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
          />
          <span className="mt-1 block text-right text-[11px] text-brand-muted">
            {note.length}/{NOTE_MAX_LENGTH}
          </span>
        </label>

        <button
          type="submit"
          data-add-to-cart
          className="mt-4 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-brand-navy px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(27,37,89,0.2)] transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
        >
          Tambah ke keranjang · {formatRupiah(total)}
        </button>
      </form>
    </div>
  )
}

export default AddToCartSheet
