# antré

Aplikasi web antrean restoran dine-in berbasis QR code dengan pre-order. MVP memakai satu restoran contoh (**Salted**).

- Pelanggan (ponsel): `/r/salted`, tanpa akun. Notifikasi hanya sticky status dan pop-up di aplikasi.
- Staf (tablet lanskap): `/staff`, login sederhana.
- Pembayaran hanya di kasir; tidak ada pembayaran di aplikasi.
- Bahasa antarmuka: Indonesia. Nama variabel/fungsi/tabel: Inggris.

## Keputusan stack (TS-01)

**Status: stack default di `AGENTS.md` cocok. Tidak perlu alternatif.**

| Bagian | Pilihan | Alasan |
| --- | --- | --- |
| Frontend | Vite + React (JavaScript) + Tailwind CSS | Cepat, sederhana, cocok untuk pemula. Build statis, mudah di-hosting gratis. |
| Routing | React Router | Rute pelanggan `/r/salted` dan staf `/staff` dalam satu aplikasi. |
| Database | Supabase PostgreSQL | Satu tempat untuk data, validasi, dan fungsi transisi status. |
| Real-time | Supabase Realtime (Postgres Changes) | Perubahan status langsung terkirim ke browser tanpa server WebSocket sendiri. |
| Job terjadwal | Supabase Cron (ekstensi `pg_cron`) | Menjalankan SQL berkala untuk transisi otomatis (mis. batalkan setelah 5 menit). Tidak butuh server cron terpisah. |
| Hosting | Netlify (paket Free) | Deploy otomatis dari Git, HTTPS, dan URL publik. Paket Free Netlify boleh dipakai untuk proyek komersial. Vercel Hobby hanya untuk demo non-komersial. |

Alasan utama: MVP hanya butuh satu database + real-time + job terjadwal. Supabase menyediakan ketiganya dalam paket gratis, sehingga tidak perlu menulis dan merawat backend sendiri. Semua validasi status dan waktu tetap dilakukan di database/server, bukan hanya di tampilan.

## Batas paket gratis Supabase

Dicek 14 Desember 2026 dari dokumentasi resmi Supabase.

| Layanan | Batas paket Free | Dampak untuk antré |
| --- | --- | --- |
| Realtime — koneksi bersamaan | 200 | Cukup untuk puluhan ponsel pelanggan + 1–2 tablet staf. |
| Realtime — pesan | 100 pesan/detik, 2 juta pesan/bulan | Sangat cukup: satu perubahan status = beberapa pesan. |
| Realtime — ukuran pesan | 256 KB (broadcast), 1 MB (perubahan Postgres) | Data antrean jauh di bawah batas. |
| Cron (`pg_cron`) | Tersedia di semua paket; tidak ada batas jumlah job per paket | Cukup untuk 1–3 job transisi otomatis. |
| Cron — rekomendasi | Maks. 8 job berjalan bersamaan, maks. 10 menit per job, interval minimum 1 detik | Job kita hanya hitungan detik/menit. |
| Database | 500 MB | Data antrean teks sangat kecil. |
| Proyek aktif | 2 proyek | Cukup untuk pengembangan + demo. |
| Egress | 5 GB/bulan | Cukup untuk demo. |
| Backup | Tidak ada | Skema dan data seed disimpan di repo. |

Perkiraan pemakaian: 1 restoran dengan ±60 perangkat aktif dan ±500 perubahan status/hari menghasilkan puluhan ribu pesan Realtime per bulan — jauh di bawah 2 juta. Batas 200 koneksi juga jauh di atas kebutuhan.

### Risiko paket gratis dan mitigasi

1. **Proyek Free dijeda setelah 1 minggu tanpa aktivitas.** Saat dijeda, URL publik dan job cron berhenti. Mitigasi: buka dashboard Supabase dan unpause sebelum demo, atau pakai Pro ($25/bulan) khusus bulan demo. Ini risiko terbesar untuk demo.
2. **Realtime butuh konfigurasi.** Tabel harus ditambahkan ke publication Realtime dan dilindungi RLS. Tanpa RLS yang benar, anon key bisa membaca data yang tidak seharusnya.
3. **`anon key` memang publik.** Keamanan bergantung pada RLS. `service_role key` tidak boleh masuk frontend atau repo.
4. **Job cron berjalan sebagai `postgres`** sehingga melewati RLS. Fungsi SQL untuk transisi otomatis harus dibuat hati-hati (mis. `security definer` + `search_path` tetap).
5. **Zona waktu cron adalah GMT.** Tenggat disimpan sebagai `timestamptz`; tampilan hanya menghitung sisa waktu dari tenggat server.
6. **Tidak ada backup di paket Free.** Simpan `schema.sql` dan `seed.sql` di repo agar data demo bisa dibuat ulang.
7. **Batas hosting gratis.** Netlify Free memberi 300 kredit/bulan; satu deploy produksi = 15 kredit, jadi sekitar 20 deploy produksi/bulan. Mitigasi: deploy hanya saat perlu, atau pakai Cloudflare Pages (gratis, bandwidth tak terbatas) bila kredit habis. Vercel Hobby **tidak boleh** untuk proyek komersial menurut ToS Vercel.

## Arsitektur singkat

```text
Browser pelanggan/staf
        │  React SPA (Netlify)
        ▼
supabase-js ──HTTPS──▶ Supabase Postgres
        ▲                    │
        └──WebSocket─────────┘  Realtime (perubahan tabel)
                             │
                        pg_cron (transisi otomatis)
```

## Teknologi terpasang

- Vite 8 + React 19 (JavaScript)
- Tailwind CSS 4 (lewat plugin `@tailwindcss/vite`)
- React Router 8 (rute sisi browser)
- Supabase JS 2 (database + Realtime)
- Oxlint (pemeriksa kode bawaan template Vite)

## Struktur folder

```text
public/             aset statis (favicon)
src/
  App.jsx                         daftar rute
  main.jsx                        titik masuk React + BrowserRouter
  index.css                       impor Tailwind
  pages/customer/CustomerPage.jsx layar pelanggan (/r/salted)
  pages/staff/StaffPage.jsx       layar staf (/staff)
  pages/NotFoundPage.jsx          halaman 404
  pages/HelloAPage.jsx            uji ubah teks (/hello-a)
  pages/HelloBPage.jsx            uji real-time (/hello-b)
  components/                     komponen bersama
  lib/supabase.js                 klien Supabase
  lib/hello.js                    query + langganan real-time
  lib/format.js                   format tanggal/jam Indonesia
docs/                             CHANGELOG.md, PROGRESS.md, SETUP-SUPABASE.md
supabase/migrations/              SQL tabel hello
```

## Menjalankan di lokal

Prasyarat: Node.js (sudah terpasang v26.15.0) dan npm.

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin contoh konfigurasi, lalu isi nilainya:
   ```bash
   cp .env.example .env
   ```
   Buka `.env` dan isi `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` dari dashboard Supabase (**Project Settings → API**). Nilai ini diperlukan untuk `/hello-a` dan `/hello-b`; panduan lengkap di `docs/SETUP-SUPABASE.md`.
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:5173` (otomatis diarahkan ke `/r/salted`).
4. Cek build produksi:
   ```bash
   npm run build
   ```
   Hasil ada di `dist/` (tidak di-commit).

Penjelasan singkat:

- `npm install` membaca `package.json` dan mengunduh library ke `node_modules/`. Folder ini tidak di-commit karena bisa dibuat ulang.
- `.env` menyimpan konfigurasi lokal yang tidak boleh masuk Git. `.env.example` hanya contoh tanpa nilai asli.
- `npm run dev` menjalankan server pengembangan dengan *hot reload*: perubahan file langsung tampil di browser.

## Setup Supabase

Langkah lengkap ada di **[docs/SETUP-SUPABASE.md](docs/SETUP-SUPABASE.md)**: membuat project, menjalankan SQL, mengisi `.env`, dan menguji real-time.

Ringkas:

1. Buat project Supabase.
2. Jalankan `supabase/migrations/20261214000000_hello.sql` di **SQL Editor**.
3. Isi `.env` dengan **Project URL** dan **anon/publishable key**.
4. Restart `npm run dev`.

Tabel `hello` hanya untuk uji. Jangan menyimpan data pelanggan di sana.

### Cara kerja real-time

1. `/hello-a` meng-update baris `hello` lewat Supabase (anon key).
2. Trigger database mengisi `updated_at`, lalu perubahan masuk publication Realtime.
3. `/hello-b` berlangganan event `UPDATE` lewat WebSocket.
4. Payload masuk → state React berubah → teks tampil tanpa refresh.

Anon key adalah key **publik**; keamanan datang dari grant + RLS, bukan dari merahasiakan key. `service_role`/secret key tidak boleh masuk frontend.

## Rute

| URL | Halaman | Status |
| --- | --- | --- |
| `/` | Redirect ke `/r/salted` | Aktif |
| `/r/salted` | Placeholder pelanggan | Placeholder |
| `/staff` | Placeholder staf | Placeholder |
| `/hello-a` | Ubah teks tabel `hello` | Butuh Supabase |
| `/hello-b` | Tampilkan teks real-time | Butuh Supabase |
| lainnya | Halaman 404 | Aktif |

Di lokal, Vite melayani semua rute ini. Saat deploy nanti, hosting perlu aturan *rewrite* ke `index.html` agar membuka `/staff` langsung tidak menghasilkan 404 (diatur pada task 6).

## Deploy

Diisi pada task 6 (hosting Netlify).

## Sumber

- Batas Realtime: https://supabase.com/docs/guides/realtime/limits
- Harga & batas paket Free: https://supabase.com/pricing
- Supabase Cron: https://supabase.com/docs/guides/cron
- Quickstart Cron: https://supabase.com/docs/guides/cron/quickstart
