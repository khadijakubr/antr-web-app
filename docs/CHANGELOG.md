# CHANGELOG

Catatan perubahan per task. Entri terbaru di atas.

## 2026-12-15 — TS-01 · Task 6: deploy Netlify (selesai)

**File:** `netlify.toml` (baru), `package.json`, `README.md`, `docs/PROGRESS.md`

**URL publik:** <https://antr-web-app.netlify.app>

**Ringkasan:** Menambahkan konfigurasi Netlify (build `npm run build`, publish `dist`, Node 22, redirect SPA `/*` → `/index.html`), syarat Node di `package.json`, dan panduan deploy lengkap di README. Branch `story/TS-01-setup-stack` di-push ke GitHub, lalu situs di-deploy lewat Netlify. Sempat terkunci 401 karena project visibility **Private**; diperbaiki menjadi **Public**.

**Hasil verifikasi:**
- Semua rute (`/`, `/r/salted`, `/staff`, `/hello-a`, `/hello-b`, 404) membalas HTTP 200.
- `/hello-b` berstatus “Terhubung real-time”.
- Klik tombol di `/hello-a` mengubah teks `/hello-b` tanpa refresh (real-time terukur 584 ms).
- Layout ponsel 390×844 dan tablet 1024×768: tidak ada overflow horizontal.
- `npm run build` + `npm run lint` sukses.

## 2026-12-15 — TS-01 · Task 5: verifikasi real-time (selesai)

**File:** `supabase/migrations/20261214000000_hello.sql`, `docs/SETUP-SUPABASE.md`, `README.md`, `docs/PROGRESS.md`

**Ringkasan:** Menambahkan `grant` SELECT/UPDATE untuk `anon` dan `authenticated` ke migrasi (penyebab error `permission denied for table hello`), menulis alur kerja real-time, dan menambahkan baris troubleshooting. Uji end-to-end dengan anon key berhasil: event `UPDATE` diterima **584 ms** setelah update, di bawah target 2 detik. Teks uji dikembalikan ke nilai sebelumnya.

**Cara uji:**
1. `npm run dev`, buka `/hello-a` dan `/hello-b` di dua jendela.
2. Status B “Terhubung real-time”; klik tombol di A.
3. Teks B berubah tanpa refresh. Hasil ukur: 584 ms.
4. `npm run build` dan `npm run lint` → sukses.

## 2026-12-14 — TS-01 · Task 5: integrasi Supabase + halaman hello (kode selesai)

**File:** `package.json`, `package-lock.json`, `src/lib/supabase.js`, `src/lib/hello.js`, `src/lib/format.js`, `src/components/SupabaseNotice.jsx`, `src/components/HelloDemoLayout.jsx`, `src/pages/HelloAPage.jsx`, `src/pages/HelloBPage.jsx`, `src/App.jsx`, `supabase/migrations/20261214000000_hello.sql`, `docs/SETUP-SUPABASE.md`, `README.md`, `.gitkeep` di `components/` dan `lib/` (dihapus)

**Ringkasan:** Menambahkan klien Supabase, query/update tabel `hello`, langganan Realtime, halaman `/hello-a` (ubah teks) dan `/hello-b` (tampil real-time), SQL tabel + RLS + trigger + publication, serta panduan setup dashboard. Halaman menampilkan petunjuk bila `.env` belum diisi.

**Status:** Kode dan build selesai. Uji end-to-end **belum** dilakukan karena project Supabase belum dibuat.

**Cara uji setelah setup:**
1. Ikuti `docs/SETUP-SUPABASE.md` (buat project, jalankan SQL, isi `.env`, restart dev).
2. Buka `/hello-a` dan `/hello-b` di dua jendela.
3. Pastikan Halaman B berstatus “Terhubung real-time”.
4. Klik “Ubah teks sekarang” di A; teks B berubah tanpa refresh, target < 2 detik.

## 2026-12-14 — TS-01 · Task 4: React Router dan halaman placeholder

**File:** `package.json`, `package-lock.json`, `src/App.jsx`, `src/main.jsx`, `src/pages/customer/CustomerPage.jsx` (baru), `src/pages/staff/StaffPage.jsx` (baru), `src/pages/NotFoundPage.jsx` (baru), `README.md`, `src/pages/customer/.gitkeep` (dihapus), `src/pages/staff/.gitkeep` (dihapus)

**Ringkasan:** Memasang React Router 8, membungkus aplikasi dengan `BrowserRouter`, dan menambahkan rute `/` (redirect ke `/r/salted`), `/r/salted` (placeholder pelanggan), `/staff` (placeholder staf), serta halaman 404 untuk alamat lain.

**Cara uji:**
1. `npm run dev`
2. Buka `http://localhost:5173/` → harus diarahkan ke `/r/salted` dan menampilkan “Selamat datang di Salted”.
3. Buka `http://localhost:5173/staff` → menampilkan “Daftar antrean staf”.
4. Buka `http://localhost:5173/alamat-salah` → menampilkan “Halaman tidak ditemukan”.
5. `npm run build` dan `npm run lint` → sukses tanpa error.

## 2026-12-14 — TS-01 · Task 3: dokumentasi progres

**File:** `docs/CHANGELOG.md`, `docs/PROGRESS.md` (baru), `docs/.gitkeep` (dihapus)

**Ringkasan:** Membuat changelog dan papan progres. Mencatat task 1–2, menambahkan 24 ID story sesuai urutan roadmap, dan menandai progres TS-01 per task.

**Cara uji:**
1. Buka `docs/PROGRESS.md`; TS-01 harus punya 3 task tercentang dan 3 belum.
2. Buka `docs/CHANGELOG.md`; ada tiga entri bertanggal 2026-12-14.
3. Jalankan `git status`; working tree bersih setelah commit.

## 2026-12-14 — TS-01 · Task 2: setup Vite, React, Tailwind

**File:** `package.json`, `package-lock.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/index.css`, `public/favicon.svg`, `.gitignore`, `.env.example`, folder `src/pages/customer/`, `src/pages/staff/`, `src/components/`, `src/lib/`, `docs/`, `README.md`

**Ringkasan:** Scaffold Vite 8 + React 19, pasang Tailwind CSS 4 lewat plugin Vite, buat halaman sementara, siapkan `.gitignore` dan `.env.example` tanpa nilai asli, serta struktur folder proyek.

**Cara uji:**
1. `npm install`
2. `npm run dev` → buka `http://localhost:5173`, halaman sementara tampil dengan gaya Tailwind.
3. `npm run build` → sukses, folder `dist/` terbentuk.
4. `npm run lint` → tanpa error.
5. `git check-ignore .env` → `.env` diabaikan; `.env.example` tetap terlacak.

## 2026-12-14 — TS-01 · Task 1: keputusan stack

**File:** `README.md`

**Ringkasan:** Memeriksa batas paket gratis Supabase (Realtime dan `pg_cron`), memutuskan stack default cocok, dan menulis alasan, batas, risiko, serta mitigasinya. Hosting utama: Netlify Free (boleh komersial); Vercel Hobby hanya untuk non-komersial.

**Cara uji:**
1. Baca bagian “Keputusan stack” dan “Batas paket gratis Supabase” di `README.md`.
2. Cocokkan angka dengan dokumentasi resmi Supabase yang tertaut di bagian “Sumber”.
3. `git log --oneline` → commit task 1 ada di riwayat.
