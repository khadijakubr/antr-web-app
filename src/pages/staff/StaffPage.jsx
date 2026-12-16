import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { signOutStaff } from '../../lib/staffAuth.js'
import { supabase } from '../../lib/supabase.js'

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

function StaffPage() {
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
    <main className="min-h-screen bg-brand-bg px-4 py-8 text-brand-ink">
      <div className="mx-auto w-full max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-[0.2em] text-brand-navy uppercase">
              antré · staf
            </span>
            <span className="rounded-full bg-brand-navy/10 px-3 py-1 text-xs font-semibold text-brand-navy">
              Salted
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            aria-busy={signingOut}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-brand-navy shadow-sm transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-wait disabled:opacity-70"
          >
            <LogoutIcon />
            {signingOut ? 'Keluar…' : 'Keluar'}
          </button>
        </header>

        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <section className="mt-10 rounded-[26px] border border-slate-200/80 bg-white p-8 shadow-[0_8px_30px_rgba(27,37,89,0.06)] lg:p-12">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-muted uppercase">
            Halaman staf
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-navy">
            Daftar antrean staf
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-brand-muted">
            Login staf sudah aktif. Daftar antrean tablet akan tampil di sini
            pada story berikutnya.
          </p>
        </section>

        <p className="mt-8 text-sm text-brand-muted">
          Kembali ke{' '}
          <Link
            className="font-semibold text-brand-navy underline underline-offset-4"
            to="/r/salted"
          >
            halaman pelanggan
          </Link>
          .
        </p>
      </div>
    </main>
  )
}

export default StaffPage
