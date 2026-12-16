import { Link } from 'react-router'
import CustomerHeader from '../../components/CustomerHeader.jsx'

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
            Rincian pesananmu akan tampil di halaman ini.
          </p>
        </section>

        <section className="mt-5 rounded-[26px] border border-dashed border-slate-300 bg-white/60 p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-brand-navy">
            <ReceiptIcon />
          </span>
          <p className="mt-3 font-semibold text-brand-ink">
            Belum ada pesanan
          </p>
          <p className="mt-1 text-sm leading-relaxed text-brand-muted">
            Pemesanan dari menu akan tersedia pada story berikutnya.
          </p>
          <Link
            to="/r/salted/menu"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white"
          >
            Lihat menu
          </Link>
        </section>
      </div>
    </main>
  )
}

export default OrdersPage
