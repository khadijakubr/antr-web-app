import { Link } from 'react-router'

function HelloDemoLayout({ label, title, description, children }) {
  return (
    <main className="min-h-screen bg-stone-50 px-6 py-10 text-stone-900">
      <div className="mx-auto max-w-xl">
        <header className="flex items-center justify-between">
          <Link
            className="text-sm font-semibold tracking-[0.2em] text-amber-600 uppercase"
            to="/"
          >
            antré
          </Link>
          <span className="rounded-full bg-stone-200 px-3 py-1 text-xs font-medium text-stone-600">
            uji real-time
          </span>
        </header>

        <section className="mt-10 rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold tracking-widest text-stone-400 uppercase">
            {label}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-3 text-stone-600">{description}</p>
          <div className="mt-8">{children}</div>
        </section>

        <nav className="mt-8 flex items-center justify-between text-sm">
          <Link
            className="font-semibold text-stone-500 underline-offset-4 hover:underline"
            to="/r/salted"
          >
            Kembali ke pelanggan
          </Link>
          <div className="flex gap-4">
            <Link
              className="font-semibold text-amber-700 underline-offset-4 hover:underline"
              to="/hello-a"
            >
              Halaman A
            </Link>
            <Link
              className="font-semibold text-amber-700 underline-offset-4 hover:underline"
              to="/hello-b"
            >
              Halaman B
            </Link>
          </div>
        </nav>
      </div>
    </main>
  )
}

export default HelloDemoLayout
