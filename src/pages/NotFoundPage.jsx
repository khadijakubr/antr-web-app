import { Link } from 'react-router'

function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-6 text-stone-900">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold tracking-[0.2em] text-amber-600 uppercase">
          404
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-4 text-stone-600">
          Alamat yang kamu buka tidak ada di antré.
        </p>
        <Link
          className="mt-6 inline-block rounded-full bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
          to="/r/salted"
        >
          Kembali ke halaman pelanggan
        </Link>
      </div>
    </main>
  )
}

export default NotFoundPage
