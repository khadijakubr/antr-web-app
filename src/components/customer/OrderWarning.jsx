// Kotak informasi sebelum pelanggan mengirim pesanan.
function OrderWarning() {
  return (
    <div
      role="note"
      aria-label="Peringatan sebelum kirim"
      className="mt-4 flex items-start gap-3 rounded-2xl bg-[#EEF0F5] px-4 py-4 text-sm leading-relaxed text-brand-navy"
    >
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-200/90 text-brand-navy">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <path d="M12 8h.01" />
        </svg>
      </span>
      <p className="text-[13px] leading-relaxed font-medium">
        Pesanan akan diteruskan ke dapur saat meja kamu dipanggil. Pesanan
        tidak dapat diubah atau dibatalkan setelah dikirim. Pembayaran
        dilakukan di kasir.
      </p>
    </div>
  )
}

export default OrderWarning
