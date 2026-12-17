function PastryIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      fill="none"
      className="h-[112px] w-[112px] shrink-0"
    >
      <circle cx="62" cy="60" r="52" fill="#FFFDF8" opacity="0.72" />
      <circle cx="62" cy="60" r="42" stroke="#E8B878" strokeDasharray="3 5" />
      <path
        d="M24 72c5-20 24-34 46-34 13 0 24 5 30 14-8-3-17-2-24 3-13 9-24 19-42 20-4 0-8-1-10-3Z"
        fill="#D58A3E"
      />
      <path
        d="M36 62c7-11 21-19 36-19 9 0 17 3 23 8"
        stroke="#B56A21"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M32 72c11-1 21-8 29-16 7-7 16-12 26-12"
        stroke="#F4C98E"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M54 48l4 11M67 45l4 12M80 47l3 10"
        stroke="#9C5715"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="94" cy="28" r="3" fill="#E8B878" />
      <circle cx="24" cy="38" r="2" fill="#D58A3E" opacity="0.7" />
    </svg>
  )
}

// Banner promosi di bagian atas halaman Menu pelanggan.
function MenuBanner() {
  return (
    <section
      aria-label="Banner Salted"
      data-menu-banner
      className="relative mt-4 overflow-hidden rounded-[26px] border border-amber-200/70 bg-gradient-to-br from-[#FFF9EE] via-[#FCEACF] to-[#F6D4A2] px-5 py-5 shadow-[0_10px_28px_rgba(180,120,45,0.14)]"
    >
      <span
        aria-hidden="true"
        className="absolute -top-8 -right-8 h-28 w-28 rounded-full bg-white/35"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-amber-300/20"
      />

      <div className="relative flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold tracking-[0.22em] text-amber-800 uppercase">
            Salted Bakery
          </p>
          <h2 className="mt-2 max-w-[210px] font-serif text-[23px] leading-[1.12] font-semibold text-brand-navy italic">
            Pastry hangat untuk menemanimu.
          </h2>
          <p className="mt-2 max-w-[215px] text-[11px] leading-relaxed font-medium text-amber-950/65">
            Pilih favoritmu dulu, kami siapkan saat kamu dipanggil.
          </p>
        </div>
        <PastryIllustration />
      </div>
    </section>
  )
}

export default MenuBanner
