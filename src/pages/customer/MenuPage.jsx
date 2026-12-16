import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import CustomerHeader from '../../components/CustomerHeader.jsx'
import { fetchQueueInfo, readQueueEntryId } from '../../lib/queue.js'
import { supabase } from '../../lib/supabase.js'
import { formatEstimateMinutes } from '../../lib/summary.js'

const STATUS_META = {
  MENUNGGU: { label: 'Menunggu', color: '#78909C' },
  KONFIRMASI: { label: 'Konfirmasi', color: '#F5A623' },
  TERKONFIRMASI: { label: 'Terkonfirmasi', color: '#4A90D9' },
  DIPANGGIL: { label: 'Dipanggil', color: '#43A047' },
  SEDANG_MAKAN: { label: 'Sedang Makan', color: '#26A69A' },
  SELESAI: { label: 'Selesai', color: '#455A64' },
  DIBATALKAN: { label: 'Dibatalkan', color: '#E53935' },
  DIBATALKAN_OTOMATIS: { label: 'Dibatalkan Otomatis', color: '#E53935' },
  DILEWATI: { label: 'Dilewati', color: '#9E9E9E' },
}

function BookIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M8 7h8" />
    </svg>
  )
}

function QueueCard({ info }) {
  const meta = STATUS_META[info.status] ?? {
    label: info.status,
    color: '#78909C',
  }

  return (
    <section
      aria-label="Status antrean"
      className="mt-5 rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(27,37,89,0.06)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wide uppercase"
          style={{ backgroundColor: `${meta.color}1A`, color: meta.color }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: meta.color }}
          />
          {meta.label}
        </span>
        <span className="text-sm text-brand-muted">
          Estimasi {formatEstimateMinutes(info.estimateMinutes)}
        </span>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-brand-muted">Nomor antreanmu</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-brand-navy">
            #{info.displayNumber}
          </p>
        </div>
        <p className="pb-1 text-right text-sm font-medium text-brand-muted">
          {info.groupsInFront === 0
            ? 'Kamu di urutan terdepan'
            : `${info.groupsInFront} antrean di depan`}
        </p>
      </div>
    </section>
  )
}

function MenuPage() {
  const [entryId] = useState(() => readQueueEntryId())
  const [info, setInfo] = useState(null)
  const [status, setStatus] = useState(entryId ? 'loading' : 'empty')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!entryId) return undefined
    let ignore = false

    fetchQueueInfo(supabase, entryId)
      .then((data) => {
        if (ignore) return
        setInfo(data)
        setStatus('ready')
      })
      .catch((error) => {
        if (ignore) return
        setErrorMessage(error.message || 'Gagal memuat antrean')
        setStatus('error')
      })

    return () => {
      ignore = true
    }
  }, [entryId, reloadKey])

  return (
    <main className="min-h-screen bg-brand-bg px-4 pb-10 text-brand-ink">
      <div className="mx-auto min-h-screen w-full max-w-[430px] bg-brand-bg">
        <CustomerHeader />

        <section className="px-1 pt-8">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-muted uppercase">
            Salted
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-navy">
            Menu
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            Halaman menu sedang disiapkan. Antreanmu tetap tersimpan di
            perangkat ini.
          </p>
        </section>

        {status === 'empty' && (
          <section className="mt-5 rounded-[26px] border border-slate-200/80 bg-white p-6 text-center shadow-[0_8px_30px_rgba(27,37,89,0.06)]">
            <p className="font-semibold text-brand-ink">
              Belum ada antrean tersimpan
            </p>
            <p className="mt-2 text-sm text-brand-muted">
              Daftar dulu dari halaman utama agar nomor antrean muncul di sini.
            </p>
            <Link
              to="/r/salted"
              className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white"
            >
              Kembali ke beranda
            </Link>
          </section>
        )}

        {status === 'loading' && (
          <div
            aria-label="Memuat antrean"
            className="mt-5 h-52 animate-pulse rounded-[26px] border border-slate-200/80 bg-white"
          />
        )}

        {status === 'error' && (
          <section className="mt-5 rounded-[26px] border border-red-100 bg-red-50/70 p-5 text-sm text-red-700">
            <p role="alert">{errorMessage}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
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
              <Link to="/r/salted" className="font-semibold underline underline-offset-4">
                Kembali ke beranda
              </Link>
            </div>
          </section>
        )}

        {status === 'ready' && info && <QueueCard info={info} />}

        <section className="mt-5 rounded-[26px] border border-dashed border-slate-300 bg-white/60 p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-brand-navy">
            <BookIcon />
          </span>
          <p className="mt-3 font-semibold text-brand-ink">
            Menu lengkap segera hadir
          </p>
          <p className="mt-1 text-sm leading-relaxed text-brand-muted">
            Daftar pastry, dessert, dan minuman akan tampil di sini pada story
            berikutnya.
          </p>
        </section>
      </div>
    </main>
  )
}

export default MenuPage
