import { Link } from 'react-router'

function CustomerPage() {
  return (
    <main className="min-h-screen bg-stone-50 px-6 py-10 text-stone-900">
      <div className="mx-auto max-w-md">
        <header className="flex items-center justify-between">
          <span className="text-sm font-semibold tracking-[0.2em] text-amber-600 uppercase">
            antré
          </span>
          <span className="rounded-full bg-stone-200 px-3 py-1 text-xs font-medium text-stone-600">
            Salted
          </span>
        </header>

        <section className="mt-16 rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold tracking-widest text-stone-400 uppercase">
            Halaman pelanggan
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            Selamat datang di Salted
          </h1>
          <p className="mt-4 text-stone-600">
            Antrean dan pre-order akan tampil di sini. Tampilan ini masih
            placeholder untuk TS-01.
          </p>
        </section>

        <p className="mt-8 text-center text-sm text-stone-500">
          Punya tablet staf?{' '}
          <Link
            className="font-semibold text-amber-700 underline-offset-4 hover:underline"
            to="/staff"
          >
            Buka halaman staf
          </Link>
          .
        </p>
      </div>
    </main>
  )
}

export default CustomerPage
