import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import SaltedLogo from '../../components/SaltedLogo.jsx'
import { signInStaff } from '../../lib/staffAuth.js'
import { supabase } from '../../lib/supabase.js'

function MailIcon() {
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
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M4.5 7.5l7.5 5.5 7.5-5.5" />
    </svg>
  )
}

function LockIcon() {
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
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </svg>
  )
}

function StaffLoginPage() {
  const navigate = useNavigate()
  const submittingRef = useRef(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setErrorMessage('')

    try {
      await signInStaff(supabase, { email, password })
      navigate('/staff', { replace: true })
    } catch (error) {
      setErrorMessage(error.message || 'Gagal masuk. Coba lagi.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-brand-bg px-4 py-8 text-brand-ink">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[430px] flex-col">
        <header className="flex items-center justify-between px-1 pb-8">
          <div className="flex items-center gap-3">
            <SaltedLogo />
            <span className="text-[19px] font-bold tracking-tight text-brand-navy">
              salted
            </span>
          </div>
          <span className="rounded-full bg-brand-navy/10 px-3 py-1 text-xs font-semibold tracking-wide text-brand-navy uppercase">
            Staf
          </span>
        </header>

        <section className="rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_rgba(27,37,89,0.06)]">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-muted uppercase">
            Portal staf
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy">
            Masuk ke dasbor staf
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            Gunakan akun staf Salted untuk mengelola antrean tamu.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="staff-email"
                className="text-xs font-semibold tracking-wide text-brand-muted uppercase"
              >
                Email
              </label>
              <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-brand-bg px-4 focus-within:border-brand-navy/40 focus-within:bg-white">
                <span className="shrink-0 text-brand-muted">
                  <MailIcon />
                </span>
                <input
                  id="staff-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  placeholder="staf@salted.test"
                  value={email}
                  disabled={submitting}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(errorMessage)}
                  className="h-13 w-full bg-transparent text-sm text-brand-ink outline-none placeholder:text-brand-muted/60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="text-xs font-semibold tracking-wide text-brand-muted uppercase"
              >
                Kata Sandi
              </label>
              <div className="mt-1.5 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-brand-bg px-4 focus-within:border-brand-navy/40 focus-within:bg-white">
                <span className="shrink-0 text-brand-muted">
                  <LockIcon />
                </span>
                <input
                  id="staff-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  disabled={submitting}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(errorMessage)}
                  className="h-13 w-full bg-transparent text-sm text-brand-ink outline-none placeholder:text-brand-muted/60"
                />
              </div>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="flex h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-brand-navy px-5 text-base font-semibold text-white shadow-[0_12px_24px_rgba(27,37,89,0.25)] transition hover:bg-brand-navy/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 animate-spin rounded-full border-2 border-white/35 border-t-white"
                  />
                  Memeriksa…
                </>
              ) : (
                'Masuk'
              )}
            </button>
          </form>

          <div className="mt-5 rounded-2xl bg-brand-bg px-4 py-3 text-xs leading-relaxed text-brand-muted">
            <span className="font-semibold text-brand-navy">Akun demo:</span>{' '}
            <span className="font-medium text-brand-ink">
              staf@salted.test
            </span>
            . Kata sandi diatur di Supabase — lihat README.
          </div>
        </section>

        <p className="mt-6 text-center text-sm text-brand-muted">
          Kembali ke{' '}
          <Link
            to="/r/salted"
            className="font-semibold text-brand-navy underline underline-offset-4"
          >
            halaman pelanggan
          </Link>
        </p>
      </div>
    </main>
  )
}

export default StaffLoginPage
