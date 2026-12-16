import { useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { signOutStaff } from '../../lib/staffAuth.js'
import { supabase } from '../../lib/supabase.js'

function QueueListIcon() {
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

function HistoryIcon() {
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
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8" />
      <path d="M3.5 4v4h4" />
      <path d="M12 8v4l3 2" />
    </svg>
  )
}

function FloorIcon() {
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
      <path d="M5 20V8.5L12 4l7 4.5V20" />
      <path d="M9 20v-5h6v5" />
      <path d="M9 10h.01M15 10h.01" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M15 8l4 4-4 4" />
      <path d="M19 12H9" />
    </svg>
  )
}

const NAV_ITEMS = [
  { to: '/staff', label: 'Antrean', Icon: QueueListIcon, end: true },
  { to: '/staff/riwayat', label: 'Riwayat', Icon: HistoryIcon, end: false },
]

function StaffSidebar() {
  const navigate = useNavigate()
  const signingOutRef = useRef(false)
  const [signingOut, setSigningOut] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleLogout() {
    if (signingOutRef.current) return
    signingOutRef.current = true
    setSigningOut(true)
    setErrorMessage('')

    try {
      await signOutStaff(supabase)
      navigate('/staff/login', { replace: true })
    } catch (error) {
      setErrorMessage(error.message || 'Gagal keluar. Coba lagi.')
    } finally {
      signingOutRef.current = false
      setSigningOut(false)
    }
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[232px] shrink-0 flex-col border-r border-slate-200/80 bg-white xl:w-[264px]">
      <div className="border-b border-slate-200/80 px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-extrabold tracking-tight text-brand-navy">
            Salted
          </span>
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-brand-muted">
            BLOKM
          </span>
        </div>
        <p className="mt-1 text-xs text-brand-muted">Floor Staff System</p>
      </div>

      <nav aria-label="Navigasi staf" className="flex-1 space-y-1 px-3 py-5">
        {NAV_ITEMS.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy ${
                isActive
                  ? 'bg-slate-100 text-brand-navy'
                  : 'text-brand-muted hover:bg-slate-50 hover:text-brand-navy'
              }`
            }
          >
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200/80 px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-brand-navy">
            <FloorIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-brand-ink">
              Waitstaff Floor 1
            </p>
            <p className="flex items-center gap-1.5 text-xs text-brand-muted">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
              />
              Aktif
            </p>
          </div>
        </div>

        {errorMessage && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {errorMessage}
          </p>
        )}

        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          aria-busy={signingOut}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-brand-muted transition hover:bg-slate-50 hover:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-wait disabled:opacity-70"
        >
          <LogoutIcon />
          {signingOut ? 'Keluar…' : 'Keluar'}
        </button>
      </div>
    </aside>
  )
}

export default StaffSidebar
