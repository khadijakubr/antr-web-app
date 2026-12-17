# Skema Data antré

Dokumen ini menjelaskan tabel, relasi, aturan akses, dan fungsi server yang dipakai aplikasi. Skema dibuat oleh:

- `supabase/migrations/20261214000000_hello.sql` — tabel uji real-time TS-01 (bukan bagian produk).
- `supabase/migrations/20261215000000_schema.sql` — seluruh skema restoran/antrean/pesanan.
- `supabase/migrations/20261217000000_dining_duration.sql` — kolom `dining_duration_seconds` (durasi makan otomatis) untuk database yang sudah ada.
- `supabase/seed/seed.sql` — data demo Salted.
- `supabase/seed/reset-demo.sql` — membersihkan data demo.

Panduan menjalankan semuanya ada di [SETUP-SUPABASE.md](SETUP-SUPABASE.md).

## 1. Relasi

```
auth.users
  ├─1 staff_members ──* restaurants
  └─1 queue_entries (owner_id = pelanggan anonim)

restaurants
  ├─1 app_config
  ├─* menu_items
  ├─* queue_entries
  ├─* orders
  └─* queue_counters (per tanggal)

queue_entries 1─1 orders 1─* order_items *─1 menu_items
```

Satu restoran punya satu konfigurasi, banyak menu, banyak antrean, dan banyak pesanan. Satu antrean punya tepat satu pre-order, dan satu pre-order punya banyak item. Harga item disalin saat memesan (`price_snapshot`), jadi perubahan harga menu tidak mengubah riwayat.

## 2. Tabel

### `restaurants`
Daftar restoran. MVP hanya satu baris: `slug = 'salted'`.

| kolom | keterangan |
| --- | --- |
| `id` | uuid tetap untuk seed/reset |
| `slug` | dipakai di URL `/r/salted`, unik, huruf kecil dan tanda hubung |
| `name` | nama tampil |
| `address` | alamat (placeholder) |
| `is_active` | restoran nonaktif disembunyikan dari publik |

Dipakai: halaman pelanggan, pemilihan restoran, semua relasi di bawah.

### `staff_members`
Menghubungkan akun Supabase Auth dengan restoran. **Tanpa baris di sini, akun bisa login tapi bukan staf.**

| kolom | keterangan |
| --- | --- |
| `id` | sama dengan `auth.users.id` |
| `restaurant_id` | restoran tempat staf bekerja |
| `name` | nama tampil |
| `role` | `staff` atau `manager` |

Dipakai: login staf, `is_staff_of()`, seluruh akses penuh staf lewat RLS.

### `app_config`
Angka bisnis per restoran, disimpan di database agar bisa diubah tanpa deploy ulang (dan dipercepat saat demo).

| kolom | default | arti |
| --- | --- | --- |
| `dine_in_minutes` | 45 | perkiraan lama satu meja dipakai |
| `active_tables` | 6 | jumlah meja aktif, dasar estimasi tunggu |
| `near_turn_minutes` | 10 | sisa tunggu ≤ 10 menit → `MENUNGGU` menjadi `KONFIRMASI` |
| `confirm_minutes` | 5 | batas pelanggan menekan konfirmasi |
| `arrive_minutes` | 15 | batas datang setelah `DIPANGGIL` sebelum boleh dilewati |

Dipakai: estimasi tunggu, tenggat konfirmasi, tenggat kedatangan, job pembatalan otomatis.

### `menu_items`
| kolom | keterangan |
| --- | --- |
| `price` | **integer rupiah**, tanpa desimal |
| `category` | `pastry`, `dessert`, `minuman` |
| `is_available` | `false` = tampil “Habis” dan tidak bisa dipesan |
| `sort_order` | urutan tampil, tidak bergantung urutan insert |
| `image_url` | menyusul saat desain HiFi |

Dipakai: daftar menu pelanggan, pre-order, pesanan staf. `create_queue_entry()` menolak item yang habis.

### `queue_entries`
| kolom | keterangan |
| --- | --- |
| `queue_number` | nomor antrean, unik per restoran per `queue_date` |
| `queue_date` | tanggal Asia/Jakarta, nomor mulai dari 1 tiap hari |
| `owner_id` | `auth.uid()` pelanggan (sesi anonim) |
| `status` | enum `queue_status` |
| `confirm_deadline_at` | diisi server saat status menjadi `KONFIRMASI` |
| `arrive_deadline_at` | diisi server saat status menjadi `DIPANGGIL` |
| `called_at`, `seated_at`, `finished_at` | jejak waktu, diisi server |
| `dining_duration_seconds` | generated column: durasi makan dalam detik (`finished_at - seated_at`), otomatis oleh database |
| `end_reason` | `dibatalkan_pelanggan`, `konfirmasi_lewat`, `dilewati`, `selesai` |

Dipakai: layar status pelanggan, daftar antrean staf, estimasi tunggu, notifikasi real-time.

### `orders` dan `order_items`
| `orders` | keterangan |
| --- | --- |
| `queue_entry_id` | unik → satu antrean satu pre-order |
| `note` | catatan umum pesanan |
| `total` | dihitung server dari `price_snapshot × qty` |

| `order_items` | keterangan |
| --- | --- |
| `menu_item_id` | menu yang dipesan (tidak bisa dihapus selama pernah dipesan) |
| `qty` | 1–30 |
| `note` | catatan per item |
| `price_snapshot` | harga saat memesan, disalin server |

Dipakai: pre-order pelanggan, daftar pesanan staf, dasar pembayaran di kasir. Pelanggan bisa mengubah item selama status antrean `MENUNGGU`/`KONFIRMASI` lewat RPC.

### `queue_counters`
Penghitung nomor antrean per `(restaurant_id, queue_date)`. Tidak punya akses API; hanya dinaikkan atomik oleh `create_queue_entry()`. Ini yang membuat nomor mulai dari 1 tiap hari tanpa bentrok saat dua pelanggan mendaftar bersamaan.

## 3. Status dan transisi

| Dari | Ke | Oleh | Syarat |
| --- | --- | --- | --- |
| MENUNGGU | KONFIRMASI | sistem | sisa tunggu ≤ `near_turn_minutes` |
| MENUNGGU | DIBATALKAN | pelanggan | — |
| KONFIRMASI | TERKONFIRMASI | pelanggan | sebelum `confirm_deadline_at` |
| KONFIRMASI | DIBATALKAN | pelanggan | — |
| KONFIRMASI | DIBATALKAN_OTOMATIS | sistem | lewat `confirm_deadline_at` |
| TERKONFIRMASI | DIPANGGIL | staf | — |
| DIPANGGIL | SEDANG_MAKAN | staf | pelanggan sudah duduk |
| DIPANGGIL | DILEWATI | staf | setelah `arrive_deadline_at` |
| SEDANG_MAKAN | SELESAI | staf | — |

Semua aturan ini ditegakkan trigger `validate_queue_transition` di database, bukan di UI. Status akhir (`SELESAI`, `DIBATALKAN`, `DIBATALKAN_OTOMATIS`, `DILEWATI`) tidak bisa diubah lagi.

## 4. Aturan akses (RLS)

| Tabel | `anon` (belum login) | Pelanggan (sesi anonim) | Staf login |
| --- | --- | --- | --- |
| `restaurants` | baca yang aktif | baca | penuh (restorannya) |
| `menu_items` | baca | baca | penuh |
| `app_config` | baca | baca | ubah |
| `queue_entries` | tidak boleh | lihat/ubah **miliknya** | penuh |
| `orders`, `order_items` | tidak boleh | lihat miliknya | penuh |
| `staff_members` | tidak boleh | baca dirinya | baca rekan satu restoran |
| `queue_counters` | tidak boleh | tidak boleh | tidak boleh |

Catatan penting:

- **Tidak ada policy INSERT** untuk pelanggan di `queue_entries`, `orders`, dan `order_items`. Pendaftaran dan ubah pesanan hanya lewat fungsi RPC, sehingga nomor antrean dan harga tidak bisa dikirim dari browser.
- **Anonymous sign-in** dipakai agar `owner_id = auth.uid()` punya arti. Anon key dipakai semua pengunjung, jadi tanpa sesi perangkat server tidak bisa membedakan pemilik antrean. Setiap perangkat mendapat user `auth.users` sendiri tanpa email/password. Jika penyimpanan browser dihapus, pelanggan kehilangan akses ke antreannya; staf bisa membantu lewat nomor HP.
- **Staf** dikenali dari baris `staff_members`. Fungsi `is_staff_of()` berjalan sebagai pemilik tabel (`security definer`) agar bisa membaca `staff_members` tanpa memicu RLS berulang.

## 5. Fungsi server

| Fungsi | Kegunaan |
| --- | --- |
| `create_queue_entry(slug, name, party_size, phone, note, items)` | Mendaftar antrean + pre-order sekaligus. Menolak jika pelanggan masih punya antrean aktif, item habis, atau menu dari restoran lain. |
| `join_queue(...)`, `cancel_queue(id)`, `confirm_arrival(id)`, `call_customer(id)`, `seat_customer(id)`, `skip_customer(id)`, `finish_customer(id)` | Aksi inti antrean TS-03 dengan validasi aktor + status asal di server. |
| `get_queue_info(entry_id)` | Posisi, grup di depan, dan estimasi menit satu antrean (TS-04). Hanya pemilik/staf/service_role. |
| `get_queue_summary()` | Total antrean aktif hari ini + estimasi pendaftar baru untuk landing (TS-04). Boleh anon. |
| `job_mark_near_turn()` | Job sistem: `MENUNGGU → KONFIRMASI` bila estimasi ≤ `near_turn_minutes`. Hanya service_role/pemilik DB. |
| `job_cancel_expired()` | Job sistem: `KONFIRMASI → DIBATALKAN_OTOMATIS` bila `confirm_deadline_at` lewat. |
| `replace_order_items(queue_entry_id, items, note)` | Mengganti seluruh isi pre-order milik sendiri selama status `MENUNGGU`/`KONFIRMASI`. |
| `is_staff_of(restaurant_id)` | Cek apakah user login adalah staf restoran tersebut. Dipakai policy RLS. |
| `validate_queue_transition()` | Trigger yang menegakkan tabel transisi, tenggat, dan mengisi timestamp. |
| `touch_updated_at()` | Trigger pengisi `updated_at` untuk `app_config` dan `orders`. |

## 6. Realtime

Tabel yang masuk publication `supabase_realtime`: `queue_entries`, `menu_items`, `app_config`, `orders`, `order_items`. RLS tetap berlaku pada event realtime, jadi pelanggan hanya menerima perubahan barisnya sendiri, sedangkan staf menerima seluruh restorannya.

## 7. Seed, reset, dan akun staf

- Seed: `supabase/seed/seed.sql` — Salted, 8 menu (Almond Croissant habis), config 45/6/10/5/15.
- Reset: `supabase/seed/reset-demo.sql` — hapus antrean/pesanan/penghitung, pulihkan config dan ketersediaan menu. Akun staf tidak dihapus.
- Akun staf: buat user di **Authentication → Users**, lalu satu baris `staff_members` dengan UID-nya. Langkah lengkap di [SETUP-SUPABASE.md](SETUP-SUPABASE.md) bagian 10.

## 8. Bukti uji (15 Desember 2026)

Diuji dari REST API memakai dua sesi anonim (A dan B):

| Uji | Hasil |
| --- | --- |
| A mendaftar antrean + 2 Kouign-Amann | nomor **1**, total **Rp90.000**, `price_snapshot` 45.000 |
| B membaca antrean A | **0 baris** |
| B membaca pesanan A | **0 baris** |
| B mengubah antrean A | **0 baris** |
| B mengubah pesanan A lewat RPC | ditolak `42501` |
| A insert langsung ke `queue_entries` | ditolak `42501` |
| A memesan menu habis | ditolak “Menu Almond Croissant sedang habis” |
| A konfirmasi dari `MENUNGGU` | ditolak (transisi tidak sah) |
| A memalsukan `confirm_deadline_at` | diabaikan, nilai tetap `null` |
| A mengubah pre-order sendiri | total menjadi **Rp45.000** (harga dihitung server) |
| A membatalkan antrean | `DIBATALKAN` / `dibatalkan_pelanggan` |
| A mengubah antrean setelah selesai | ditolak |
| `anon` (tanpa sesi) membaca `queue_entries` | ditolak `42501` |

## 9. Keputusan desain

- **Harga integer rupiah** — tidak ada pembulatan desimal; `price_snapshot` menjaga riwayat.
- **Nomor antrean per hari** — unik pada `(restaurant_id, queue_date)`; besok mulai dari 1 lagi.
- **Penghitung di tabel** — sequence PostgreSQL tidak bisa reset harian; `queue_counters` dinaikkan dengan `on conflict do update` yang atomik.
- **Validasi di database** — RLS membatasi baris, trigger membatasi transisi, RPC menghitung angka. UI hanya menampilkan.
- **Satu antrean aktif per pelanggan** — mencegah satu orang mengambil beberapa nomor.
- **Warna aksen tidak di database** — cukup konstanta di kode selama MVP satu restoran.

## 10. Batasan saat ini

- Belum ada UI yang memakai tabel ini (story UI menyusul).
- Job terjadwal TS-04 perlu ekstensi `pg_cron` aktif di project; bila belum aktif, `job_mark_near_turn()` dan `job_cancel_expired()` tetap bisa dipanggil manual dari SQL Editor.
- Akun staf belum punya halaman login.
- Sesi anonim hilang jika penyimpanan browser dibersihkan.
- `hello` masih ada sebagai tabel uji TS-01.
