import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import CustomerHeader from '../../components/CustomerHeader.jsx'
import RegistrationForm from '../../components/RegistrationForm.jsx'
import SaltedLogo from '../../components/SaltedLogo.jsx'
import {
  joinQueue,
  readQueueEntryId,
  saveQueueEntryId,
} from '../../lib/queue.js'
import { supabase } from '../../lib/supabase.js'
import { fetchQueueSummary, formatEstimateMinutes } from '../../lib/summary.js'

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

function PeopleIcon() {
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
      <path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20" />
      <circle cx="10" cy="8" r="3.2" />
      <path d="M20 20v-1.4a3.4 3.4 0 0 0-2.6-3.3" />
      <path d="M15.5 5.1a3.2 3.2 0 0 1 0 5.8" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

function SummaryRow({ icon, label, value, loading }) {
  return (
    <div className="flex items-center gap-3.5 px-5 py-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-brand-navy">
        {icon}
      </span>
      <span className="flex-1 text-[15px] font-medium text-brand-muted">
        {label}
      </span>
      {loading ? (
        <span className="h-5 w-16 animate-pulse rounded-md bg-slate-100" />
      ) : (
        <span className="text-[17px] font-bold text-brand-ink">{value}</span>
      )}
    </div>
  )
}

function CustomerPage() {
  const navigate = useNavigate()
  const outletContext = useOutletContext()
  const [summary, setSummary] = useState(null)
  const [status, setStatus] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [savedQueueId, setSavedQueueId] = useState(() => readQueueEntryId())
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const submittingRef = useRef(false)

  useEffect(() => {
    let ignore = false

    fetchQueueSummary(supabase)
      .then((data) => {
        if (ignore) return
        setSummary(data)
        setStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat ringkasan antrean')
        setStatus('error')
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  async function handleRegister(values) {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setSubmitError('')

    try {
      const entry = await joinQueue(supabase, values)
      saveQueueEntryId(entry.id)
      setSavedQueueId(entry.id)
      outletContext?.onQueueRegistered?.(entry.id)
      navigate('/r/salted/menu')
    } catch (error) {
      setSubmitError(error.message || 'Gagal bergabung ke antrean')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const loading = status === 'loading'
  const estimateValue =
    status === 'ready'
      ? formatEstimateMinutes(summary?.estimateMinutes ?? 0)
      : '—'
  const queueValue =
    status === 'ready' ? `${summary?.totalActive ?? 0} orang` : '—'

  return (
    <main className="min-h-screen bg-brand-bg px-4 pb-10 text-brand-ink">
      <div className="mx-auto min-h-screen w-full max-w-[430px] bg-brand-bg">
        <CustomerHeader />

        <section className="flex flex-col items-center px-4 pt-14 text-center">
          <SaltedLogo size="lg" showDot />
          <h1 className="mt-5 text-[27px] leading-tight font-extrabold tracking-tight text-brand-navy">
            salted
          </h1>
        </section>

        <section
          aria-label="Ringkasan antrean"
          className="mt-8 rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
        >
          <SummaryRow
            icon={<ClockIcon />}
            label="Waktu estimasi"
            value={estimateValue}
            loading={loading}
          />
          <div className="mx-5 border-t border-slate-200/80" />
          <SummaryRow
            icon={<PeopleIcon />}
            label="Jumlah antrian"
            value={queueValue}
            loading={loading}
          />
          {status === 'error' && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-red-100 bg-red-50/70 px-5 py-3.5 text-left text-sm text-red-700"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => {
                  setStatus('loading')
                  setErrorMessage('')
                  setReloadKey((key) => key + 1)
                }}
                className="font-semibold underline underline-offset-4"
              >
                Coba lagi
              </button>
            </div>
          )}
        </section>

        {savedQueueId && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>Kamu sudah punya antrean tersimpan di perangkat ini.</span>
            <Link
              to="/r/salted/menu"
              className="font-semibold underline underline-offset-4"
            >
              Lihat antrean
            </Link>
          </div>
        )}

        <RegistrationForm onSubmit={handleRegister} disabled={submitting} />

        <div className="mt-6 space-y-3">
          {submitError && (
            <p
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {submitError}
            </p>
          )}
          <button
            type="submit"
            form="registration-form"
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
                Mendaftarkan…
              </>
            ) : (
              <>
                Gabung Antrean
                <ArrowRightIcon />
              </>
            )}
          </button>
        </div>
      </div>
    </main>
  )
}

export default CustomerPage
