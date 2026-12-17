// Kotak peringatan sebelum pelanggan mengirim pesanan.
function OrderWarning() {
  return (
    <div
      role="note"
      aria-label="Peringatan sebelum kirim"
      className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm leading-relaxed text-amber-950"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 h-5 w-5 shrink-0 text-[#F5A623]"
      >
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      </svg>
      <p className="font-medium">
        Pesanan tidak dapat diubah atau dibatalkan setelah dikirim.
      </p>
    </div>
  )
}

export default OrderWarning
