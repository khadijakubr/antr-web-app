import SaltedLogo from './SaltedLogo.jsx'

function UserIcon() {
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
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  )
}

function CustomerHeader() {
  return (
    <header className="flex items-center justify-between border-b border-slate-200/80 px-3 py-5">
      <div className="flex items-center gap-3">
        <SaltedLogo />
        <span className="text-[19px] font-bold tracking-tight text-brand-navy">
          salted
        </span>
      </div>
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200/80 text-brand-navy"
      >
        <UserIcon />
      </span>
    </header>
  )
}

export default CustomerHeader
