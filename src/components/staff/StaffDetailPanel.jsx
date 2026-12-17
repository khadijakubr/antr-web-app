import Badge from '../Badge.jsx'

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

function DetailRow({ label, children, valueClassName = '' }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold tracking-[0.08em] text-brand-muted uppercase">
        {label}
      </dt>
      <dd className={`mt-1 text-sm font-semibold text-brand-ink ${valueClassName}`}>
        {children}
      </dd>
    </div>
  )
}

// Panel kanan dashboard staf: detail pelanggan yang dipilih dari tabel.
function StaffDetailPanel({ entry }) {
  return (
    <aside
      aria-label="Detail pelanggan"
      className="hidden w-[280px] shrink-0 xl:block"
    >
      <div className="h-full min-h-[560px] rounded-[22px] border border-slate-200/70 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.05)]">
        {entry ? (
          <div data-detail-panel>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-[0.12em] text-brand-muted uppercase">
                  Detail Pelanggan
                </p>
                <h2 className="mt-1 truncate text-xl font-extrabold tracking-tight text-brand-navy">
                  {entry.displayNumber}
                </h2>
              </div>
              <Badge status={entry.status} />
            </div>

            <dl className="mt-5 space-y-4 border-t border-slate-100 pt-4">
              <DetailRow label="Nama">{entry.name}</DetailRow>
              <DetailRow label="Jumlah orang">
                {entry.partySize} orang
              </DetailRow>
              <DetailRow label="Nomor ponsel" valueClassName="tabular-nums">
                {entry.phone || '—'}
              </DetailRow>
              <DetailRow label="Status">
                <Badge status={entry.status} />
              </DetailRow>
            </dl>
          </div>
        ) : (
          <div className="flex h-full min-h-[520px] flex-col items-center justify-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-brand-navy">
              <PeopleSearchIcon />
            </span>
            <h2 className="mt-5 text-lg font-bold text-brand-navy">
              Detail Pelanggan
            </h2>
            <p className="mt-2 max-w-[220px] text-sm leading-relaxed text-brand-muted">
              Pilih pelanggan untuk melihat detail
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}

export default StaffDetailPanel
