import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import CustomerHeader from '../../components/CustomerHeader.jsx'
import CartItemList from '../../components/customer/CartItemList.jsx'
import CartSummary from '../../components/customer/CartSummary.jsx'
import OrderWarning from '../../components/customer/OrderWarning.jsx'
import SubmittedOrderCard from '../../components/customer/SubmittedOrderCard.jsx'
import { useCart } from '../../hooks/useCart.js'
import { cartItemCount, cartTotal } from '../../lib/cart.js'
import { fetchSubmittedOrder, submitOrder } from '../../lib/order.js'
import { readQueueEntryId } from '../../lib/queue.js'
import { supabase } from '../../lib/supabase.js'

function ReceiptIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-4 2V4a1 1 0 0 1 1-1Z" />
      <path d="M9 8h6" />
      <path d="M9 12h6" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4Z" />
      <path d="m13.5 6.5 4 4" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M21 3 10 14" />
      <path d="m21 3-7 18-4-7-7-4 18-7Z" />
    </svg>
  )
}

function OrdersPage() {
  const { items, updateQuantity, removeItem, clearCart } = useCart()
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitNotice, setSubmitNotice] = useState('')
  const [submittedOrder, setSubmittedOrder] = useState(null)
  const [orderStatus, setOrderStatus] = useState(() =>
    readQueueEntryId() ? 'loading' : 'ready',
  )
  const [orderError, setOrderError] = useState('')
  const [orderReloadKey, setOrderReloadKey] = useState(0)
  const [editingCart, setEditingCart] = useState(false)
  const submittingRef = useRef(false)
  const count = cartItemCount(items)
  const hasItems = items.length > 0
  const showCart = hasItems && !submittedOrder

  // Muat pesanan yang sudah terkirim untuk antrean ini (sumber: server).
  useEffect(() => {
    const entryId = readQueueEntryId()
    if (!entryId) return undefined

    let ignore = false
    fetchSubmittedOrder(supabase, entryId)
      .then((order) => {
        if (ignore) return
        setSubmittedOrder(order)
        setOrderError('')
        setOrderStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setOrderError(error.message || 'Gagal memuat pesanan')
        setOrderStatus('error')
      })

    return () => {
      ignore = true
    }
  }, [orderReloadKey])

  function handleRetryOrder() {
    setOrderError('')
    setOrderStatus('loading')
    setOrderReloadKey((value) => value + 1)
  }

  async function handleSubmitOrder() {
    if (submittingRef.current || !hasItems) return

    setSubmitError('')
    setSubmitNotice('')
    const entryId = readQueueEntryId()
    if (!entryId) {
      setSubmitError(
        'Kamu belum punya antrean aktif. Daftar dulu dari halaman utama.',
      )
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    try {
      await submitOrder(supabase, entryId, items)
      clearCart()
      setSubmitNotice('Pesanan berhasil dikirim.')
      setOrderError('')
      setOrderStatus('loading')
      setOrderReloadKey((value) => value + 1)
    } catch (error) {
      setSubmitError(error.message || 'Gagal mengirim pesanan')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-brand-bg px-4 pb-10 text-brand-ink">
      <div className="mx-auto min-h-screen w-full max-w-[430px] bg-brand-bg">
        <CustomerHeader />

        <section className="px-1 pt-8">
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-brand-navy">
            {showCart ? 'Keranjang' : 'Pesanan'}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
            {submittedOrder
              ? 'Pesananmu sudah terkirim ke restoran.'
              : showCart
                ? `${count} Item dipilih`
                : 'Rincian pesananmu akan tampil di halaman ini.'}
          </p>
        </section>

        {submitNotice && (
          <div
            role="status"
            className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
          >
            {submitNotice}
          </div>
        )}

        {orderError && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{orderError}</span>
            <button
              type="button"
              onClick={handleRetryOrder}
              className="shrink-0 cursor-pointer font-semibold underline underline-offset-4"
            >
              Coba lagi
            </button>
          </div>
        )}

        {submittedOrder ? (
          <SubmittedOrderCard order={submittedOrder} />
        ) : orderStatus === 'loading' ? (
          <div
            aria-label="Memuat pesanan"
            className="mt-5 h-44 animate-pulse rounded-[26px] border border-slate-200/80 bg-white"
          />
        ) : showCart ? (
          <>
            <section
              aria-labelledby="cart-title"
              data-cart-card
              className="mt-5 rounded-[22px] border border-slate-200/70 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="cart-title"
                  className="text-lg font-bold text-brand-navy"
                >
                  Rincian Menu
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingCart((value) => !value)}
                  aria-expanded={editingCart}
                  data-edit-cart
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-brand-navy transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
                >
                  <PencilIcon />
                  {editingCart ? 'Selesai' : 'Ubah'}
                </button>
              </div>
              <div className="mt-4">
                <CartItemList
                  items={items}
                  editable={editingCart}
                  onQuantityChange={updateQuantity}
                  onRemove={removeItem}
                />
              </div>
              <CartSummary total={cartTotal(items)} />
            </section>
            <OrderWarning />
            {submitError && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {submitError}
              </div>
            )}
            <button
              type="button"
              onClick={handleSubmitOrder}
              disabled={submitting}
              data-submit-order
              className="mt-5 inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand-navy px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(27,37,89,0.2)] transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Mengirim pesanan…' : 'Kirim Pesanan'}
              {!submitting && <SendIcon />}
            </button>
            <Link
              to="/r/salted/menu"
              data-add-more
              className="mt-3 inline-flex h-[52px] w-full items-center justify-center rounded-2xl bg-[#E9ECF2] px-5 text-sm font-semibold text-brand-navy transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
            >
              Tambah Menu Lain
            </Link>
          </>
        ) : (
          <section className="mt-5 rounded-[26px] border border-dashed border-slate-300 bg-white/60 p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-brand-navy">
              <ReceiptIcon />
            </span>
            <p className="mt-3 font-semibold text-brand-ink">
              Belum ada pesanan
            </p>
            <p className="mt-1 text-sm leading-relaxed text-brand-muted">
              Tambahkan item dari menu untuk mulai mengisi keranjang.
            </p>
            <Link
              to="/r/salted/menu"
              className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white"
            >
              Lihat menu
            </Link>
          </section>
        )}
      </div>
    </main>
  )
}

export default OrdersPage
