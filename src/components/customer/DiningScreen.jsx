import CustomerHeader from '../CustomerHeader.jsx'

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

function CashierIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </svg>
  )
}

// Layar pelanggan saat sudah duduk (SEDANG_MAKAN). Ringkasan pesanan masih
// kosong; akan disambung ke data pesanan pada US-09.
function DiningScreen({ info, onBackHome }) {
  return (
    <main className="min-h-screen bg-brand-bg text-brand-ink">
      <div className="mx-auto min-h-screen w-full max-w-[430px]">
        <CustomerHeader />

        <div className="px-5 pt-8 pb-10">
          <section className="rounded-[26px] border border-[#26A69A]/25 bg-white px-6 py-7 text-center shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#26A69A]/12 text-[#1E7F76]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7"
              >
                <path d="M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V9Z" />
                <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" />
                <path d="M4 21h13" />
              </svg>
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-brand-navy">
              Selamat makan
            </h1>
            {info?.displayNumber && (
              <p className="mt-2 text-sm font-medium text-brand-muted">
                Antrean #{info.displayNumber}
              </p>
            )}
          </section>

          <section
            aria-labelledby="order-summary-title"
            className="mt-4 rounded-[22px] border border-slate-200/70 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.05)]"
          >
            <h2
              id="order-summary-title"
              className="text-base font-bold text-brand-navy"
            >
              Ringkasan Pesanan
            </h2>
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-brand-bg/60 px-4 py-5 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-brand-navy">
                <ReceiptIcon />
              </span>
              <p className="mt-2.5 text-sm font-semibold text-brand-ink">
                Belum ada pesanan
              </p>
              <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                Rincian pesanan akan tampil di sini.
              </p>
            </div>
          </section>

          <section className="mt-4 flex items-center gap-3 rounded-[22px] border border-slate-200/70 bg-white px-5 py-4 shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-navy/8 text-brand-navy">
              <CashierIcon />
            </span>
            <p className="text-sm font-bold text-brand-navy">Bayar di kasir</p>
          </section>

          <button
            type="button"
            onClick={onBackHome}
            className="mt-5 flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl bg-brand-navy px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(27,37,89,0.2)] transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    </main>
  )
}

export default DiningScreen
