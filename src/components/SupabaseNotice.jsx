function SupabaseNotice() {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
      <p className="font-semibold">Supabase belum dikonfigurasi</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        <li>
          Buat project Supabase, lalu jalankan SQL di{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5">
            supabase/migrations/20261214000000_hello.sql
          </code>
          .
        </li>
        <li>
          Isi <code className="rounded bg-amber-100 px-1 py-0.5">.env</code>{' '}
          dengan <code>VITE_SUPABASE_URL</code> dan{' '}
          <code>VITE_SUPABASE_ANON_KEY</code>.
        </li>
        <li>
          Jalankan ulang <code>npm run dev</code> agar Vite membaca{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5">.env</code>.
        </li>
      </ol>
      <p className="mt-3">
        Panduan lengkap ada di <code>docs/SETUP-SUPABASE.md</code>.
      </p>
    </div>
  )
}

export default SupabaseNotice
