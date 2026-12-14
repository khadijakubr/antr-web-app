import { useEffect, useState } from 'react'
import HelloDemoLayout from '../components/HelloDemoLayout'
import SupabaseNotice from '../components/SupabaseNotice'
import { formatDateTime, formatTime } from '../lib/format'
import { getHello, updateHelloText } from '../lib/hello'
import { isSupabaseConfigured } from '../lib/supabase'

function HelloAPage() {
  const [hello, setHello] = useState(null)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true
    getHello()
      .then((row) => {
        if (active) setHello(row)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleChange() {
    setIsSaving(true)
    setError('')

    try {
      const row = await updateHelloText(
        `Halo dari Halaman A — diubah pukul ${formatTime()}`,
      )
      setHello(row)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <HelloDemoLayout
      label="Halaman A"
      title="Ubah teks"
      description="Tombol di bawah mengubah baris hello id = 1 di Supabase. Buka Halaman B di jendela lain untuk melihat efek real-time."
    >
      {!isSupabaseConfigured ? (
        <SupabaseNotice />
      ) : (
        <>
          <div className="rounded-2xl bg-stone-100 p-5">
            <p className="text-xs font-semibold tracking-widest text-stone-400 uppercase">
              Teks saat ini
            </p>
            <p className="mt-2 text-lg font-semibold break-words">
              {isLoading ? 'Memuat…' : (hello?.text ?? '—')}
            </p>
            {hello && (
              <p className="mt-2 text-xs text-stone-500">
                Diperbarui {formatDateTime(hello.updated_at)}
              </p>
            )}
          </div>

          <button
            className="mt-6 w-full rounded-full bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-stone-300"
            disabled={isSaving || isLoading}
            onClick={handleChange}
            type="button"
          >
            {isSaving ? 'Mengubah…' : 'Ubah teks sekarang'}
          </button>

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

export default HelloAPage
