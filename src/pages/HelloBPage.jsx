import { useEffect, useState } from 'react'
import HelloDemoLayout from '../components/HelloDemoLayout'
import SupabaseNotice from '../components/SupabaseNotice'
import { formatDateTime } from '../lib/format'
import { getHello, subscribeHello } from '../lib/hello'
import { isSupabaseConfigured } from '../lib/supabase'

const STATUS_LABELS = {
  SUBSCRIBED: 'Terhubung real-time',
  CHANNEL_ERROR: 'Gagal terhubung',
  TIMED_OUT: 'Koneksi habis waktu',
  CLOSED: 'Koneksi tertutup',
}

function HelloBPage() {
  const [hello, setHello] = useState(null)
  const [status, setStatus] = useState('MENYAMBUNG')
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true

    // Jangan timpa data real-time yang lebih baru dengan hasil fetch yang telat.
    const applyHello = (row) => {
      setHello((current) => {
        if (!current) return row
        return new Date(row.updated_at) >= new Date(current.updated_at)
          ? row
          : current
      })
    }

    getHello()
      .then((row) => {
        if (active) applyHello(row)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const unsubscribe = subscribeHello({
      onChange: (row) => {
        if (active) applyHello(row)
      },
      onStatus: (nextStatus) => {
        if (active) setStatus(nextStatus)
      },
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const isConnected = status === 'SUBSCRIBED'
  const isFailed = status === 'CHANNEL_ERROR' || status === 'TIMED_OUT'

  return (
    <HelloDemoLayout
      label="Halaman B"
      title="Lihat teks real-time"
      description="Halaman ini mendengarkan perubahan tabel hello. Ubah teks dari Halaman A; teks di sini harus berubah tanpa refresh."
    >
      {!isSupabaseConfigured ? (
        <SupabaseNotice />
      ) : (
        <>
          <div
            className="flex items-center gap-2 text-sm font-medium text-stone-600"
            role="status"
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isConnected
                  ? 'bg-green-500'
                  : isFailed
                    ? 'bg-red-500'
                    : 'bg-amber-500'
              }`}
            />
            {isConnected
              ? STATUS_LABELS[status]
              : (STATUS_LABELS[status] ?? 'Menyambungkan…')}
          </div>

          <div
            aria-live="polite"
            className="mt-4 rounded-2xl bg-stone-100 p-5"
          >
            <p className="text-xs font-semibold tracking-widest text-stone-400 uppercase">
              Teks dari database
            </p>
            <p className="mt-3 text-2xl font-bold break-words">
              {isLoading ? 'Memuat…' : (hello?.text ?? '—')}
            </p>
            {hello && (
              <p className="mt-3 text-xs text-stone-500">
                Diperbarui {formatDateTime(hello.updated_at)}
              </p>
            )}
          </div>

          {error && (
            <p
              className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}
        </>
      )}
    </HelloDemoLayout>
  )
}

export default HelloBPage
