function PeopleSearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-8 w-8"
    >
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19v-1.2A3.8 3.8 0 0 1 6.8 14h4.4A3.8 3.8 0 0 1 15 17.8V19" />
      <circle cx="17" cy="11" r="2.8" />
      <path d="M19.5 19l2 2" />
    </svg>
  )
}

// Ruang panel kanan dashboard staf; isi detail pelanggan menyusul di US-10.
function StaffDetailPanel() {
  return (
    <aside className="hidden w-[280px] shrink-0 lg:block xl:w-[340px]">
      <div className="flex h-full min-h-[560px] flex-col items-center justify-center rounded-[22px] border border-slate-200/70 bg-white px-6 text-center shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-brand-navy">
          <PeopleSearchIcon />
        </span>
        <h2 className="mt-5 text-lg font-bold text-brand-navy">
          Detail Pelanggan
        </h2>
        <p className="mt-2 max-w-[220px] text-sm leading-relaxed text-brand-muted">
          Pilih pelanggan untuk melihat detail dan pesanan.
        </p>
      </div>
    </aside>
  )
}

export default StaffDetailPanel
