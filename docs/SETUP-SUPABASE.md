# Setup Supabase untuk TS-01

Panduan ini dilakukan **manual di dashboard Supabase** (agen tidak bisa membuat akun atau mengisi kredensial). Setelah selesai, halaman `/hello-a` dan `/hello-b` bisa menguji sinkron real-time.

## 1. Buat project

1. Buka <https://supabase.com/dashboard> dan masuk/buat akun.
2. Klik **New project**.
3. Isi:
   - **Name:** `antre` (bebas)
   - **Database Password:** kata sandi kuat — simpan di tempat aman
   - **Region:** Southeast Asia (Singapore) agar dekat ke Indonesia
4. Klik **Create new project**, lalu tunggu ±2 menit sampai status siap.

Paket Free cukup untuk uji ini. Ingat: project Free dijeda setelah 1 minggu tanpa aktivitas.

## 2. Jalankan SQL tabel `hello`

1. Di dashboard project, buka **SQL Editor** → **New query**.
2. Buka file `supabase/migrations/20261214000000_hello.sql` di repo, salin **seluruh isinya**, tempel ke editor.
3. Klik **Run**.
4. Hasil yang benar: **“Success. No rows returned”**.
5. Cek **Table Editor** → tabel `hello` → harus ada satu baris `id = 1`, teks `Halo dari Supabase`.

SQL itu membuat:

- tabel `hello` (`id`, `text`, `updated_at`);
- trigger yang mengisi `updated_at` otomatis;
- grant SELECT/UPDATE untuk role `anon` dan `authenticated`;
- RLS: anon boleh baca dan ubah **hanya** baris `id = 1`;
- tabel dimasukkan ke publication Realtime `supabase_realtime`.

## 3. Ambil URL dan anon/publishable key

1. Buka **Project Settings** (ikon gear) → **API** (di dashboard baru: **API Keys**).
2. Salin:
   - **Project URL** — bentuknya `https://xxxx.supabase.co`
   - **anon public key** — di dashboard baru disebut **publishable key** (`sb_publishable_...`)
3. **Jangan** salin `service_role` / `secret key`. Key itu melewati RLS dan tidak boleh ada di frontend.

## 4. Isi `.env`

Di folder proyek:

```bash
cp .env.example .env
```

Buka `.env`, isi tanpa tanda kutip:

```dotenv
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...atau-sb_publishable_...
```

`.env` sudah diabaikan Git. Jangan pernah commit file ini.

## 5. Jalankan ulang dev server

Vite hanya membaca `.env` saat start.

1. Hentikan server lama: `Ctrl+C`.
2. Jalankan lagi:
   ```bash
   npm run dev
   ```

## 6. Uji real-time

1. Buka `http://localhost:5173/hello-a` di jendela pertama.
2. Buka `http://localhost:5173/hello-b` di jendela kedua (boleh di sampingnya).
3. Di Halaman B, status harus **“Terhubung real-time”** (titik hijau).
4. Klik **“Ubah teks sekarang”** di Halaman A.
5. Teks di Halaman B harus berubah **tanpa refresh**, target < 2 detik.
6. Klik beberapa kali; waktu `updated_at` juga harus ikut berubah.

## 7. Cara kerja real-time

1. **Halaman A** mengirim `update` ke baris `hello` lewat PostgREST memakai anon key.
2. Database mengubah baris, trigger mengisi `updated_at`, lalu perubahan masuk WAL.
3. Tabel `hello` ada di publication `supabase_realtime`, jadi server Realtime menerima perubahan.
4. **Halaman B** sudah berlangganan channel `postgres_changes` (event `UPDATE`, filter `id = 1`) sejak halaman dibuka.
5. Payload tiba lewat WebSocket → `setHello()` → React render ulang. Tidak ada polling atau refresh.
6. Grant memberi role `anon` izin menyentuh tabel; RLS SELECT/UPDATE membatasi baris yang boleh dibaca/diubah. Tanpa grant, error `permission denied`; tanpa policy, update ditolak RLS.

Uji 15 Desember 2026: event `UPDATE` diterima dalam **584 ms** setelah tombol ditekan.

## 8. Jika bermasalah

| Gejala | Kemungkinan penyebab | Perbaikan |
| --- | --- | --- |
| Muncul “Supabase belum dikonfigurasi” | `.env` belum ada / salah nama variabel | Pastikan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, lalu restart `npm run dev` |
| Halaman B tetap “Menyambungkan…” | Tabel belum masuk publication Realtime | Jalankan ulang blok `alter publication` di file SQL |
| Error `Invalid API key` | Key salah atau terpotong | Salin ulang publishable/anon key, tanpa spasi |
| Error `relation "hello" does not exist` | SQL dijalankan di project yang salah | Pilih project yang benar, jalankan SQL lagi |
| Error `PGRST116` / tidak ada baris | Seed belum masuk | Jalankan ulang bagian `insert into public.hello` |
| Error `permission denied for table hello` | Role `anon` belum punya grant tabel | Jalankan `grant usage on schema public to anon, authenticated;` lalu `grant select, update on table public.hello to anon, authenticated;` |
| Update ditolak RLS | Policy belum dibuat | Jalankan ulang bagian policy di SQL |
| Teks berubah tapi B tidak ikut | Realtime belum aktif untuk tabel | Cek **Database → Replication** / `pg_publication_tables` |

Buka Console browser (F12) untuk melihat pesan error yang lebih lengkap.

## 9. Skema restoran, menu, dan antrean (TS-02)

1. **Nyalakan anonymous sign-in:** **Authentication → Sign In / Providers → Anonymous sign-ins → Enable**.
   Tanpa ini pelanggan tidak punya identitas, sehingga `owner_id` tidak bisa diisi dan RLS tidak bisa membandingkan pemilik antrean.
2. Buka **SQL Editor → New query**, tempel seluruh isi `supabase/migrations/20261215000000_schema.sql`, klik **Run**.
   Hasil benar: **“Success. No rows returned”**. File ini aman dijalankan berulang.
3. Cek di **Table Editor**: `restaurants`, `staff_members`, `app_config`, `menu_items`, `queue_entries`, `orders`, `order_items`, `queue_counters`.
4. `queue_counters` sengaja tanpa akses langsung; nomor antrean hanya dibuat lewat fungsi `create_queue_entry()`.

Yang dibuat file itu:
- enum `queue_status` dengan 9 status sesuai AGENTS.md;
- `queue_number` unik per restoran per tanggal, dihitung atomik di server;
- trigger `validate_queue_transition`: transisi status, tenggat 5 menit konfirmasi, tenggat 15 menit kedatangan, semua dihitung server;
- RPC `create_queue_entry()` dan `replace_order_items()` untuk pendaftaran dan ubah pre-order;
- RLS: pelanggan hanya barisnya sendiri, staf akses penuh, `anon` hanya baca katalog;
- tabel antrean/menu/config/pesanan masuk publication Realtime.

## 10. Data demo dan akun staf

### Jalankan seed

1. **SQL Editor → New query**, tempel seluruh isi `supabase/seed/seed.sql`, klik **Run**.
2. Hasilnya satu baris ringkasan: `Salted | salted | 8 | 1 | 45 | 6 | 10 | 5 | 15`.
3. Seed aman dijalankan berulang (upsert berdasarkan id tetap) dan tidak menghapus antrean.

Isi seed: restoran `salted`, 8 menu (Almond Croissant ditandai **habis**), serta konfigurasi 45 menit makan / 6 meja / 10 menit mendekati giliran / 5 menit konfirmasi / 15 menit kedatangan.

`seed.sql` sekarang membungkus data ke fungsi `public.seed_demo_data()` lalu menjalankannya. Tujuannya: `reset-demo.sql` memanggil fungsi yang sama, jadi daftar menu hanya ditulis di satu tempat. Fungsi itu tidak bisa dipanggil lewat API (grant-nya dicabut).

### Reset data demo

Jalankan `supabase/seed/reset-demo.sql` di SQL Editor. Skrip:

1. menghapus semua antrean, pesanan, item pesanan (cascade), dan penghitung nomor harian;
2. memulihkan restoran, menu, dan konfigurasi ke kondisi seed;
3. menampilkan ringkasan: `antrean_tersisa`, `pesanan_tersisa`, `item_tersisa`, `counter_tersisa` harus **0**; `jumlah_menu` **8**; `menu_habis` **1**.

Akun staf tidak dihapus. Reset memakai fungsi dari `seed.sql`, jadi jalankan `seed.sql` minimal sekali lebih dulu — setelah pembaruan ini, jalankan ulang sekali agar fungsinya terbentuk.

### Buat 1 akun staf demo

1. **Authentication → Users → Add user**:
   - **Email:** `staf@salted.test`
   - **Password:** minimal 6 karakter (catat di tempat aman)
   - Centang **Auto Confirm User**
2. Salin **UID** user tersebut, lalu jalankan di SQL Editor:

   ```sql
   insert into public.staff_members (id, restaurant_id, name, role)
   values (
     '<UID-DARI-AUTH-USERS>',
     'a0000000-0000-4000-8000-000000000001',
     'Staf Demo',
     'staff'
   )
   on conflict (id) do update
   set restaurant_id = excluded.restaurant_id,
       name = excluded.name,
       role = excluded.role;
   ```

3. Cek dengan `select id, email from auth.users;` bila lupa UID.

Tanpa baris `staff_members`, akun itu hanya bisa login tetapi **tidak** dianggap staf (`is_staff_of()` selalu false).

## 11. Catatan keamanan

Tabel `hello` sengaja boleh diubah siapa pun yang punya anon key — hanya untuk uji. Jangan menaruh data pelanggan atau pesanan di tabel ini. Tabel produksi nanti harus punya RLS ketat dan aturan transisi status di server.
