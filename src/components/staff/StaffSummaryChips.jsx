function QueueIcon() {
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
      <path d="M8 6h12M8 12h12M8 18h12" />
      <circle cx="4" cy="6" r="1" fill="currentColor" />
      <circle cx="4" cy="12" r="1" fill="currentColor" />
      <circle cx="4" cy="18" r="1" fill="currentColor" />
    </svg>
  )
}

function ClockIcon() {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function DiningIcon() {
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
      <path d="M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V9Z" />
      <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M4 21h13" />
    </svg>
  )
}

const CHIP_STYLES = [
  {
    key: 'totalActive',
    label: 'Jumlah Antrean',
    hint: 'Antrean aktif hari ini',
    unit: '',
    Icon: QueueIcon,
    color: '#1b2559',
    tint: 'rgba(27,37,89,0.08)',
  },
  {
    key: 'estimateMinutes',
    label: 'Estimasi Tunggu',
    hint: 'Perkiraan pendaftar baru',
    unit: 'menit',
    Icon: ClockIcon,
    color: '#F5A623',
    tint: 'rgba(245,166,35,0.14)',
  },
  {
    key: 'diningCount',
    label: 'Sedang Makan',
    hint: 'Tamu sedang di meja',
    unit: '',
    Icon: DiningIcon,
    color: '#26A69A',
    tint: 'rgba(38,166,154,0.14)',
  },
]

// Tiga chip ringkasan di atas dashboard staf.
function StaffSummaryChips({ overview, status, errorMessage, onRetry }) {
  const loading = status === 'loading'

  return (
    <section aria-label="Ringkasan antrean hari ini">
      <div className="grid gap-4 sm:grid-cols-3">
        {CHIP_STYLES.map(({ key, label, hint, unit, Icon, color, tint }) => (
          <article
            key={key}
            className="flex items-center gap-4 rounded-[22px] border border-slate-200/70 bg-white px-5 py-4 shadow-[0_8px_30px_rgba(27,37,89,0.05)]"
          >
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: tint, color }}
            >
              <Icon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-[0.12em] text-brand-muted uppercase">
                {label}
              </p>
              {loading ? (
                <span className="mt-1.5 block h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
              ) : (
                <p className="mt-0.5 flex items-baseline gap-1.5">
                  <span
                    className="text-2xl font-extrabold tracking-tight tabular-nums"
                    style={{ color: key === 'totalActive' ? '#1b2559' : color }}
                  >
                    {overview?.[key] ?? 0}
                  </span>
                  {unit && (
                    <span className="text-xs font-semibold text-brand-muted">
                      {unit}
                    </span>
                  )}
                </p>
              )}
              <p className="mt-0.5 truncate text-xs text-brand-muted">{hint}</p>
            </div>
          </article>
        ))}
      </div>

      {status === 'error' && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 cursor-pointer font-semibold underline underline-offset-4"
          >
            Coba lagi
          </button>
        </div>
      )}
    </section>
  )
}

export default StaffSummaryChips
