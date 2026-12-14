import { Link } from 'react-router'

function StaffPage() {
  return (
    <main className="min-h-screen bg-stone-100 px-6 py-10 text-stone-900">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between">
          <span className="text-sm font-semibold tracking-[0.2em] text-amber-600 uppercase">
            antré · staf
          </span>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
            Salted
          </span>
        </header>

        <section className="mt-16 rounded-3xl border border-stone-200 bg-white p-8 shadow-sm lg:p-12">
          <p className="text-xs font-semibold tracking-widest text-stone-400 uppercase">
            Halaman staf
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            Daftar antrean staf
          </h1>
          <p className="mt-4 max-w-xl text-stone-600">
            Login staf dan daftar antrean akan tampil di sini. Tampilan ini
            masih placeholder untuk TS-01.
          </p>
        </section>

        <p className="mt-8 text-sm text-stone-500">
          Kembali ke{' '}
          <Link
            className="font-semibold text-amber-700 underline-offset-4 hover:underline"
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
