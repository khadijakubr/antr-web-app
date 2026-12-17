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
  const submittingRef = useRef(false)
  const count = cartItemCount(items)
  const hasItems = items.length > 0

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
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-muted uppercase">
            Salted
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-navy">
            Pesanan
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            {submittedOrder
              ? 'Pesananmu sudah terkirim ke restoran.'
              : hasItems
                ? 'Periksa kembali item yang akan kamu pesan.'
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
        ) : hasItems ? (
          <>
            <section
              aria-labelledby="cart-title"
              className="mt-5 rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="cart-title"
                  className="text-base font-bold text-brand-navy"
                >
                  Keranjang
                </h2>
                <span className="rounded-full bg-brand-bg px-3 py-1 text-xs font-semibold text-brand-navy">
                  {count} item
                </span>
              </div>
              <div className="mt-4">
                <CartItemList
                  items={items}
                  onQuantityChange={updateQuantity}
                  onRemove={removeItem}
                />
              </div>
            </section>
            <CartSummary total={cartTotal(items)} />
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
              className="mt-4 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-brand-navy px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(27,37,89,0.2)] transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Mengirim pesanan…' : 'Kirim pesanan'}
            </button>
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
