# CHANGELOG

Catatan perubahan per task. Entri terbaru di atas.

## 2026-12-17 — US-18 · Task 3: urutan terbaru & real-time di Riwayat (selesai)

**File:** `src/lib/staffDashboard.js`, `src/pages/staff/StaffHistoryPage.jsx`, `tests/staffDashboard.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `sortStaffHistory(entries)`: urutkan terbaru di atas berdasarkan `finishedAt ?? createdAt` (tanpa mengubah array asli); bila waktu sama, nomor antrean lebih besar di atas. `fetchStaffHistory` memakai urutan ini dan query database `.order('created_at', { ascending: false })`.
- Tambah `subscribeToStaffHistory(client, onChange)`: berlangganan `postgres_changes` tabel `queue_entries` (channel `staff-history-<n>`), lepas channel saat unmount.
- `StaffHistoryPage` memasang langganan real-time; setiap perubahan antrean memicu muat ulang riwayat sehingga baris hasil baru muncul di urutan teratas tanpa refresh.
- Catatan: status `SELESAI` punya `finished_at`; `DILEWATI`/`DIBATALKAN` belum punya timestamp hasil di database, sehingga urutannya memakai `created_at` sebagai fallback.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **163 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 1024×768:
  - Data uji awal tampil berurutan **terbaru di atas**: `A-236 Uji US-18T3 Baru` (selesai 2 jam lalu) → `A-235 Uji US-18T3 Tengah` (dilewati, daftar 4 jam lalu) → `A-234 Uji US-18T3 Lama` (selesai 6 jam lalu).
  - Halaman dibiarkan terbuka, lalu baris `A-237 Uji US-18T3 Live` (selesai sekarang) di-insert dari klien lain: muncul di indeks 0 dalam **832 ms** tanpa reload (marker `window.__us18NoReload` tetap `tetap`).
  - Tanpa overflow (`1024 = 1024`) atau exception; data uji dihapus.

**Cara uji manual:**
1. Buka `/staff/riwayat`; pastikan baris paling atas adalah hasil yang paling baru.
2. Biarkan halaman terbuka di satu tab, lalu dari tab/perangkat lain tandai tamu **Selesai makan**, **Lewati pelanggan**, atau batalkan antrean.
3. Kembali ke tab Riwayat tanpa refresh: baris hasil baru muncul di bagian atas dengan badge dan durasi yang benar.
4. Muat ulang halaman; urutan terbaru di atas tetap sama.

## 2026-12-17 — US-18 · Task 2: durasi makan per pelanggan di Riwayat (selesai)

**File:** `src/lib/format.js`, `src/lib/staffDashboard.js`, `src/components/staff/StaffHistoryTable.jsx`, `tests/format.test.mjs`, `tests/staffDashboard.test.mjs`, `tests/staffHistoryTable.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `formatDiningDuration(seconds)`: `2 detik`, `45 menit`, `1 jam 5 menit`, `2 jam`; nilai kosong/negatif/tidak valid menjadi `—`.
- `normalizeStaffEntry` memakai `dining_duration_seconds` bila tersedia; bila belum ada, durasi dihitung dari `finished_at - seated_at` (detik, minimal 0). Ini membuat Riwayat tetap menampilkan durasi walau migrasi kolom generated belum dijalankan di database remote (dicek: kolom belum ada).
- Tabel Riwayat menambah kolom **Durasi Makan** antara **Jumlah** dan **Hasil**; tamu yang selesai menampilkan durasi, tamu dilewati/dibatalkan menampilkan `—`. Lebar minimum tabel disesuaikan menjadi 620 px.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **160 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 1024×768 (database remote tanpa kolom `dining_duration_seconds`): header tabel `NO / NAMA / JUMLAH / DURASI MAKAN / HASIL`; `Uji US-18T2 Menit` (`SELESAI`, `seated_at` 25 menit lalu, `finished_at` 5 menit lalu) → **20 menit**; `Uji US-18T2 Jam` (selisih 65 menit) → **1 jam 5 menit**; `Uji US-18T2 Dilewati` → **—**; tanpa overflow (`1024 = 1024`, lebar tabel 764 px) atau exception; data uji dihapus.

**Cara uji manual:**
1. Buat tamu sampai **Selesai makan** (atau gunakan data riwayat yang punya `seated_at` dan `finished_at`).
2. Buka `/staff/riwayat`; kolom **Durasi Makan** menampilkan durasi sesuai selisih waktu duduk sampai selesai (mis. `45 menit`, `1 jam 5 menit`).
3. Tamu berstatus **Dilewati/Dibatalkan** menampilkan `—` di kolom durasi.
4. Bila migrasi `dining_duration_seconds` sudah dijalankan, nilai durasi diambil langsung dari kolom database; bila belum, aplikasi menghitung dari timestamp.

## 2026-12-17 — US-18 · Task 1: tabel hasil di halaman Riwayat (selesai)

**File:** `src/lib/staffDashboard.js`, `src/components/staff/StaffHistoryTable.jsx` (baru), `src/pages/staff/StaffHistoryPage.jsx`, `tests/staffDashboard.test.mjs`, `tests/staffHistoryTable.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `HISTORY_QUEUE_STATUSES` (`SELESAI`, `DILEWATI`, `DIBATALKAN`, `DIBATALKAN_OTOMATIS`) dan `fetchStaffHistory(client)`: ambil `restaurant_id` dari RPC `get_queue_summary`, lalu baca `queue_entries` restoran tersebut dengan status akhir (semua tanggal), dinormalisasi lewat `normalizeStaffEntry`.
- Komponen `StaffHistoryTable`: tabel **No / Nama / Jumlah / Hasil**, badge status memakai `Badge` yang sama dengan dashboard (warna konsisten), jumlah tamu, baris skeleton saat loading, dan keadaan kosong **Belum ada riwayat antrean.**
- `StaffHistoryPage` memuat riwayat saat halaman dibuka, menampilkan alert + tombol **Coba lagi** bila gagal, dan tetap mempertahankan tabel saat muat ulang gagal setelah data pernah tampil.
- `DIBATALKAN_OTOMATIS` tetap ditampilkan sebagai **Dibatalkan Otomatis** dengan warna merah `#E53935` agar hasil pembatalan otomatis tidak tertukar dengan pembatalan pelanggan.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **155 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 1024×768: login staf → klik **Riwayat** di sidebar → `/staff/riwayat` aktif (menu Riwayat `aria-current="page"`), heading **Riwayat**, tabel No/Nama/Jumlah/Hasil; data uji 4 status tampil dengan benar: `A-212 Uji US-18 Selesai` (`Selesai`, `rgb(69, 90, 100)`), `A-213 Uji US-18 Dilewati` (`Dilewati`, `rgb(158, 158, 158)`), `A-214 Uji US-18 Dibatalkan` (`Dibatalkan`, `rgb(229, 57, 53)`), `A-215 Uji US-18 Batal Otomatis` (`Dibatalkan Otomatis`, `rgb(229, 57, 53)`); tanpa overflow (`1024 = 1024`) atau exception; data uji dihapus.

**Cara uji manual:**
1. Login staf di `/staff/login`, klik **Riwayat** di sidebar kiri.
2. Pastikan halaman `/staff/riwayat` terbuka dan menu **Riwayat** aktif.
3. Buat tamu dengan hasil berbeda (selesai makan, dilewati, dibatalkan) lalu buka Riwayat: setiap baris tampil dengan nomor, nama, jumlah orang, dan badge **Selesai / Dilewati / Dibatalkan** berwarna sesuai palet status.
4. Bila belum ada data akhir, pastikan pesan **Belum ada riwayat antrean.** tampil.

## 2026-12-17 — US-19 · Task 2: filter kategori menu (selesai)

**File:** `src/lib/menu.js`, `src/components/customer/MenuCategoryFilter.jsx` (baru), `src/pages/customer/MenuPage.jsx`, `tests/menuCategoryFilter.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `MENU_FILTERS` dan `filterMenuItems(items, filter)` dengan urutan opsi **Semua, Makanan, Minuman, Camilan**.
- Pemetaan kategori data ke filter: `pastry` → **Camilan**, `dessert` → **Makanan**, `minuman` → **Minuman**; filter tidak dikenal kembali ke **Semua** dan urutan item tidak berubah.
- Komponen `MenuCategoryFilter` (dropdown native `<select>` berlabel **Filter kategori menu**) tampil di atas daftar menu saat menu siap; state filter hanya menyaring tampilan, tidak menyentuh keranjang.
- Keadaan kosong per filter memberi pesan **Belum ada menu <Kategori>** + **Coba pilih kategori lain.**

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **148 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 390×844:
  - Opsi dropdown: `Semua`, `Makanan`, `Minuman`, `Camilan`.
  - **Semua** → 8 item (Pastry/Dessert/Minuman); **Minuman** → 1 item (`Iced Americano`, grup Minuman); **Makanan** → 1 item (`Chocolate Soufflé`, grup Dessert); **Camilan** → 6 item pastry; **Semua** → 8 item lagi.
  - Tambah `1× Kouign-Amann` ke keranjang sebelum filter: badge keranjang tetap `1` di setiap filter; tab **Pesanan** menampilkan `1x Kouign-Amann Rp 45.000`, total `Rp 45.000`, **Bayar di kasir**.
  - Tanpa overflow (`390 = 390`) atau exception; data uji dihapus.

**Cara uji manual:**
1. Buka `/r/salted/menu` di layar ponsel; tambah satu item ke keranjang.
2. Buka dropdown **Kategori**; coba **Minuman**, **Makanan**, **Camilan**, lalu **Semua**.
3. Pastikan daftar menu tersaring sesuai kategori dan badge keranjang di tab **Pesanan** tidak hilang.
4. Buka tab **Pesanan**; item yang ditambahkan tetap ada di keranjang.

## 2026-12-17 — US-19 · Task 1: banner di halaman Menu (selesai)

**File:** `src/components/customer/MenuBanner.jsx` (baru), `src/pages/customer/MenuPage.jsx`, `tests/menuBanner.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `MenuBanner`: banner hangat bergradasi krem-amber dengan ilustrasi pastry SVG dan teks **Salted Bakery** / **Pastry hangat untuk menemanimu.** / ajakan memilih menu sebelum dipanggil.
- Banner diletakkan di bagian atas konten halaman Menu, setelah header dan sebelum judul **Menu**; tidak berisi tombol/tautan sehingga tidak mengganggu keranjang.
- Jarak atas judul Menu disesuaikan (`pt-8` → `pt-6`) agar banner dan judul tetap rapat.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **145 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 390×844: banner tampil di atas judul (`top 97–283 px`, lebar 350 px), teks `SALTED BAKERY Pastry hangat untuk menemanimu. Pilih favoritmu dulu, kami siapkan saat kamu dipanggil.`, 8 item menu tetap tampil, tanpa overflow (`390 = 390`) atau exception; data uji dihapus.

**Cara uji manual:**
1. Daftar antrean, buka `/r/salted/menu` di layar ponsel 390 px.
2. Banner tampil di atas judul **Menu** dengan ilustrasi pastry dan teksnya.
3. Scroll ke daftar menu; semua item tetap tampil dan tombol **Tambah** tetap bisa membuka lembar tambah ke keranjang.

## 2026-12-17 — US-17 · Task 2: aksi selesai makan + catat finished_at & durasi (selesai, migrasi manual)

**File:** `supabase/migrations/20261215000000_schema.sql`, `supabase/migrations/20261217000000_dining_duration.sql` (baru), `src/lib/staffDashboard.js`, `tests/staffDashboard.test.mjs`, `scripts/test-status-transitions.mjs`, `docs/schema.md`, `docs/status-machine.md`, `docs/SETUP-SUPABASE.md`, `docs/PROGRESS.md`

**Ringkasan:**
- Aksi server `SEDANG_MAKAN → SELESAI` memakai RPC `finish_customer` (sudah ada di skema): status `SELESAI`, `finished_at = now()`, `end_reason = 'selesai'`.
- Tambah kolom generated `queue_entries.dining_duration_seconds` = `floor(finished_at - seated_at)` dalam detik (0 bila negatif, `null` bila belum selesai). Dihitung otomatis database sehingga selalu cocok dengan timestamp.
- Migrasi baru `supabase/migrations/20261217000000_dining_duration.sql` untuk database yang sudah berjalan; skema awal `20261215000000_schema.sql` juga ikut diperbarui untuk instalasi baru.
- `normalizeStaffEntry` sekarang memetakan `finishedAt` dan `diningDurationSeconds`; `finishCustomer` mengembalikan keduanya.
- `scripts/test-status-transitions.mjs` memeriksa `finished_at >= seated_at` dan `dining_duration_seconds` cocok dengan selisih timestamp (toleransi < 1 dtk).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **143 PASS / 0 FAIL**; `npm run build` sukses.
- E2E Task 1 (sebelumnya): aksi UI `finish_customer` menyimpan `status=SELESAI`, `end_reason=selesai`, `finished_at` terisi; selisih `finished_at - seated_at` ±2 dtk.
- **Belum terverifikasi di database remote:** kolom `dining_duration_seconds` belum ada sampai migrasi baru dijalankan manual (dicek: `column queue_entries.dining_duration_seconds does not exist`).

**Langkah manual (wajib):**
1. Buka Supabase Dashboard → **SQL Editor → New query**.
2. Tempel seluruh isi `supabase/migrations/20261217000000_dining_duration.sql`, klik **Run** (hasil: “Success. No rows returned”).
3. Verifikasi: `npm run test:transitions` (butuh `.env.test`); cek baris `1F staf: SEDANG_MAKAN -> SELESAI` memuat `durasi=<N> dtk`.
4. Cek manual di **Table Editor → queue_entries** setelah menandai selesai makan: `finished_at` terisi dan `dining_duration_seconds` = selisih detik `seated_at` → `finished_at`.

**Cara uji manual aplikasi:**
1. Buat tamu sampai **Sedang Makan** (daftar → konfirmasi → panggil → **Sudah duduk**).
2. Tunggu beberapa detik, lalu klik **Selesai makan** di `/staff`.
3. Baris hilang dari tabel **Sedang Makan** tanpa refresh; cek database `queue_entries`: `status = SELESAI`, `finished_at` terisi, `dining_duration_seconds` sama dengan `finished_at - seated_at`.

## 2026-12-17 — US-17 · Task 1: tombol Selesai makan di tabel Sedang Makan (selesai)

**File:** `src/lib/staffDashboard.js`, `src/components/staff/StaffQueueTables.jsx`, `src/pages/staff/StaffQueuePage.jsx`, `tests/staffDashboard.test.mjs`, `tests/staffFinishButton.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `canFinishCustomer(status)` (hanya `SEDANG_MAKAN`) dan `finishCustomer(client, entryId)` yang memanggil RPC `finish_customer` lalu menormalkan baris hasil.
- Tabel **Sedang Makan** kini punya tombol **Selesai makan** di kolom Aksi (`FinishButton`); saat diproses label menjadi **Menyelesaikan…** dan tombol nonaktif. Tabel Antrean tidak menampilkan tombol ini.
- `StaffQueuePage` menyimpan `finishingId`, memanggil `finishCustomer`, lalu memuat ulang dashboard; galat server ditampilkan lewat alert yang sudah ada.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **142 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 1024×768:
  - Tamu uji `A-198` (`Uji US-17 Selesai`) tampil di tabel **Sedang Makan** dengan tombol **Selesai makan** aktif; `1 tamu`; tanpa overflow (`1024 = 1024`).
  - Klik **Selesai makan** → baris hilang tanpa refresh dalam **681 ms**, header berubah `0 tamu` + **Belum ada tamu yang sedang makan.**, tanpa alert/exception.
  - DB: `status=SELESAI`, `end_reason=selesai`, `seated_at=2026-12-17T06:15:27.951718+00:00`, `finished_at=2026-12-17T06:15:30.029516+00:00` (durasi ±2 dtk).
  - Panggil ulang `finish_customer` ditolak server: `"Bisa selesai hanya dari status SEDANG_MAKAN, bukan SELESAI"`.
  - Data uji dihapus.

**Cara uji manual:**
1. Buat tamu berstatus **Sedang Makan** (daftar → konfirmasi → panggil → **Sudah duduk**).
2. Buka `/staff`; baris tamu muncul di tabel **Sedang Makan** dengan tombol **Selesai makan**.
3. Klik **Selesai makan**; baris langsung hilang dan jumlah tamu berkurang tanpa refresh.
4. Cek database `queue_entries`: `status = SELESAI`, `finished_at` terisi, `end_reason = selesai`.

## 2026-12-17 — US-10 · Task 2: isi pesanan di panel dan jumlah item di tabel (selesai)

**File:** `src/components/staff/StaffDetailPanel.jsx`, `src/components/staff/StaffOrderCell.jsx`, `src/lib/staffDashboard.js`, `tests/staffDetailPanel.test.mjs`, `tests/staffOrderCell.test.mjs`, `tests/staffDashboard.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `StaffDetailPanel` kini punya bagian **Isi Pesanan**: setiap item tampil `qty× Nama` beserta catatan item, lalu **Total** (format `Rp124.000`) dan label **Bayar di kasir**. Bila pelanggan belum memesan, panel menampilkan **Belum ada pesanan**.
- Badge status di header panel dihapus agar tidak dobel dengan baris **Status**.
- Kolom **Pesanan** di tabel Antrean dan Sedang Makan (`StaffOrderCell`) kini hanya menampilkan jumlah total porsi (`3 item`, atau `—` bila kosong); rincian item, catatan, dan total pindah ke panel kanan.
- Helper `orderItemCount(order)` ditambahkan untuk menjumlahkan `qty` item pesanan.
- Panel dan tabel memakai data real-time yang sudah ada (`subscribeToStaffQueue` pada `queue_entries`, `orders`, `order_items`); `StaffQueuePage` menyinkronkan ulang pelanggan terpilih setiap data dimuat ulang sehingga isi pesanan ikut berubah tanpa refresh.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **136 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 1280×800:
  - Pilih tamu uji `A-197` (`Uji US-10 Pesanan`): panel `ISI PESANAN Belum ada pesanan`, kolom Pesanan `—`.
  - Kirim pesanan `2× Kouign-Amann` (catatan `Tanpa gula`) + `1× Chocolate Soufflé`: tanpa reload sel berubah `3 item`, panel menampilkan `2× Kouign-Amann CATATAN Tanpa gula`, `1× Chocolate Soufflé`, `Total Rp155.000`, `Bayar di kasir` dalam 1,46 dtk; baris tetap terpilih.
  - Ubah pesanan menjadi `2× Chocolate Soufflé` + catatan `Less ice`: tanpa reload sel `2 item`, panel `Rp130.000`, catatan lama hilang, dalam 1,12 dtk; baris tetap terpilih.
  - Tanpa exception; data uji dihapus.

**Cara uji manual:**
1. Daftar antrean dari ponsel, buka `/staff` (≥1280 px), pilih baris tamu → panel menampilkan **Belum ada pesanan**.
2. Dari ponsel, tambah item + catatan lalu **Kirim Pesanan**; tanpa refresh, kolom **Pesanan** berubah jadi `N item` dan panel menampilkan item, jumlah, catatan, total, serta **Bayar di kasir**.
3. Ubah pesanan dari ponsel (selama status masih awal) lalu kirim ulang; panel dan sel **Pesanan** ikut berubah otomatis.
4. Pilih tamu lain tanpa pesanan → panel kembali menampilkan **Belum ada pesanan**.

## 2026-12-17 — US-10 · Task 1: panel kanan detail pelanggan (selesai)

**File:** `src/lib/staffDashboard.js`, `src/components/staff/StaffDetailPanel.jsx`, `src/components/staff/StaffQueueTables.jsx`, `src/pages/staff/StaffDashboardLayout.jsx`, `src/pages/staff/StaffQueuePage.jsx`, `tests/staffDashboard.test.mjs`, `tests/staffDetailPanel.test.mjs` (baru), `tests/staffRowSelection.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Query dashboard staf kini ikut mengambil `phone`; `normalizeStaffEntry` menambahkan `phone`.
- `StaffDetailPanel` menerima `entry` terpilih: menampilkan nomor antrean, nama, jumlah orang, nomor ponsel, dan badge status. Tanpa pilihan, panel menampilkan keadaan kosong persis **"Pilih pelanggan untuk melihat detail"**.
- Baris tabel **Antrean** dan **Sedang Makan** bisa diklik atau dipilih dengan Enter/Space (`tabindex=0`, `data-entry-row`, `data-selected`); klik tombol aksi di dalam baris tidak ikut memilih baris. Baris terpilih ditandai latar `#EEF2FF`.
- `StaffDashboardLayout` menyimpan pelanggan terpilih dan membaginya lewat Outlet context; `StaffQueuePage` meneruskan pilihan ke tabel dan menyinkronkan ulang pelanggan terpilih saat data real-time dimuat ulang (panel ikut diperbarui, atau kosong lagi bila pelanggan keluar dari daftar).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **132 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 1280×800 (panel kanan tampil di `xl`):
  - Awal: dua baris tamu uji `A-194`/`A-195` belum terpilih; panel kosong **"Detail Pelanggan Pilih pelanggan untuk melihat detail"**; tanpa overflow (`1280 = 1280`).
  - Klik baris A-194 (`Uji US-10 Satu`, 3 orang, `081211112222`): panel menampilkan `DETAIL PELANGGAN · A-194 · Menunggu · NAMA Uji US-10 Satu · JUMLAH ORANG 3 orang · NOMOR PONSEL 081211112222 · STATUS Menunggu`; baris A-194 `data-selected=true`, baris lain `false`.
  - Klik baris A-195 (`Uji US-10 Dua`, 5 orang, `081233334444`): panel berubah ke data A-195; A-194 kembali `false`.
  - Tanpa exception; data uji dihapus.

**Cara uji manual:**
1. Daftar dua antrean dari ponsel (nama, jumlah orang, dan nomor ponsel berbeda).
2. Buka `/staff` di jendela lebar ≥1280 px (panel kanan tampil) lalu login.
3. Sebelum memilih baris, panel kanan menampilkan **"Pilih pelanggan untuk melihat detail"**.
4. Klik salah satu baris → panel menampilkan nama, jumlah orang, nomor ponsel, dan status pelanggan tersebut; baris ditandai.
5. Klik baris tamu lain → panel berubah mengikuti tamu tersebut. Tombol aksi (mis. **Panggil**) tidak memilih baris.

## 2026-12-17 — US-09 · Penyesuaian UI C5 Keranjang (selesai)

**File:** `src/pages/customer/OrdersPage.jsx`, `src/components/customer/CartItemList.jsx`, `src/components/customer/CartSummary.jsx`, `src/components/customer/OrderWarning.jsx`, `src/lib/menu.js`, `tests/cartItems.test.mjs`, `tests/cartSummary.test.mjs`, `tests/orderWarning.test.mjs`, `tests/menu.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tampilan keranjang disesuaikan dengan desain **C5 - Keranjang**: judul **Keranjang** + `N Item dipilih`, kartu **Rincian Menu** dengan tombol **Ubah** (pensil) / **Selesai**, ikon kategori di kotak abu-abu, format `1x Nama` dan harga `Rp 45.000`, catatan tetap di bawah nama, total + **Termasuk pajak resto 10%** + **Bayar di kasir** di dalam kartu yang sama.
- Mode **Ubah** menampilkan stepper `−`/`+` (batas 1–30) dan tombol **Hapus** per baris; tampilan ringkas menyembunyikan kontrol tersebut.
- Kotak info abu-abu dengan ikon `i` memuat pesan dapur, peringatan wajib **"Pesanan tidak dapat diubah atau dibatalkan setelah dikirim."**, dan **"Pembayaran dilakukan di kasir."**
- Tombol utama **Kirim Pesanan** (ikon kirim) dan tombol sekunder **Tambah Menu Lain** ke `/r/salted/menu`.
- `formatRupiahSpaced` ditambahkan untuk format harga ber-spasi di keranjang; status Terkirim/keadaan kosong tidak diubah.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **127 PASS / 0 FAIL**; `npm run build` sukses.
- E2E 390×844: judul **Keranjang**, `2 Item dipilih`, **Rincian Menu** + **Ubah**, baris `1x Kouign-Amann Rp 45.000` dan `1x Chocolate Soufflé Rp 65.000`, total `Rp 110.000`, teks pajak satu baris, **Bayar di kasir**, kotak info lengkap, **Kirim Pesanan**, **Tambah Menu Lain**; tanpa overflow/exception.
- Mode **Ubah**: tombol menjadi **Selesai**, stepper & **Hapus** tampil, `−` nonaktif di jumlah 1; `+` mengubah baris menjadi `2x` dan total `Rp 155.000` (`3 Item dipilih`); **Hapus** menyisakan 1 item `Rp 65.000`; **Tambah Menu Lain** membuka `/r/salted/menu`; **Kirim Pesanan** tetap sukses menyimpan pesanan dan menampilkan status **Terkirim**.
- Data uji dibersihkan.

**Cara uji manual:**
1. Daftar antrean, tambah 2 item dari Menu, buka tab **Pesanan**.
2. Pastikan tampilan sesuai desain C5: **Keranjang**, `2 Item dipilih`, kartu **Rincian Menu** dengan **Ubah**, ikon item, harga `Rp xx.xxx`, total + pajak + **Bayar di kasir**, kotak info, **Kirim Pesanan**, **Tambah Menu Lain**.
3. Klik **Ubah** → stepper `−`/`+` dan **Hapus** muncul; ubah jumlah, pastikan total dan jumlah item berubah; klik **Selesai**.
4. Klik **Tambah Menu Lain** → kembali ke Menu. Kembali ke tab **Pesanan**, klik **Kirim Pesanan** → status **Terkirim** tampil.

## 2026-12-17 — US-09 · Task 5: status Terkirim di tab Pesanan + tombol Kembali ke Menu (selesai)

**File:** `src/lib/order.js`, `src/pages/customer/OrdersPage.jsx`, `src/components/customer/SubmittedOrderCard.jsx` (baru), `tests/order.test.mjs`, `tests/submittedOrderCard.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- `fetchSubmittedOrder(client, entryId)` membaca `orders` beserta `order_items` dan nama menu dari server, lalu `normalizeSubmittedOrder` memetakan item, jumlah, catatan (`null` → `''`), `price_snapshot`, dan total. Pesanan tanpa item dianggap belum ada (`null`).
- Komponen `SubmittedOrderCard` menampilkan kartu read-only: badge **Terkirim**, daftar item `jumlah× nama` + catatan + harga baris, **Total harga**, **Bayar di kasir**, dan tombol **Kembali ke Menu** ke `/r/salted/menu`. Tidak ada tombol ubah/hapus.
- Tab **Pesanan** (`/r/salted/pesanan`) memuat pesanan terkirim saat halaman dibuka (tetap tampil setelah reload), menampilkan skeleton saat memuat dan alert + **Coba lagi** bila gagal. Bila belum ada pesanan dan keranjang kosong, keadaan kosong **Belum ada pesanan** tetap tampil. Setelah kirim sukses, kartu Terkirim langsung dimuat ulang dari server.
- Story **US-09 selesai**; progres 16/24.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **125 PASS / 0 FAIL**; `npm run build` sukses.
- E2E ponsel 390×844 (pelanggan baru, keranjang `3× Kouign-Amann` catatan `Tanpa gula` + `1× Chocolate Soufflé`, total `Rp200.000`):
  - Sebelum kirim: **Belum ada pesanan**, **Lihat menu** → `/r/salted/menu`, tanpa kartu Terkirim/tombol Kembali ke Menu.
  - Klik **Kirim pesanan** → dalam **379 ms** muncul kartu **Terkirim** berisi `3× Kouign-Amann Rp135.000 · Catatan Tanpa gula`, `1× Chocolate Soufflé Rp65.000`, `Total harga Rp200.000`, `Bayar di kasir`, tombol **Kembali ke Menu**; keranjang kosong/tidak tersimpan; tidak ada tombol ubah/hapus; tanpa overflow (`390 = 390`) atau exception.
  - Reload halaman: status **Terkirim** dan rincian tetap sama dari server, notifikasi sukses tidak muncul lagi.
  - Klik **Kembali ke Menu** → tiba di `/r/salted/menu` dengan judul **Menu**, tanpa overflow.
  - Data uji dihapus setelah tes.

**Cara uji manual:**
1. Daftar antrean baru, buka tab **Pesanan** tanpa isi keranjang → harus tampil **Belum ada pesanan** dan tautan **Lihat menu**.
2. Tambah item dari Menu lalu klik **Kirim pesanan** di tab **Pesanan** → kartu **Terkirim** tampil dengan item, jumlah, catatan, total, **Bayar di kasir**, dan tombol **Kembali ke Menu**.
3. Muat ulang halaman → status **Terkirim** tetap tampil (diambil dari server).
4. Klik **Kembali ke Menu** → kembali ke halaman Menu.

## 2026-12-17 — US-09 · Task 4: kirim pesanan ke server + tampil di dashboard staf (selesai)

**File:** `src/lib/order.js` (baru), `src/context/CartContext.jsx`, `src/pages/customer/OrdersPage.jsx`, `src/lib/staffDashboard.js`, `src/components/staff/StaffOrderCell.jsx` (baru), `src/components/staff/StaffQueueTables.jsx`, `tests/order.test.mjs` (baru), `tests/staffOrderCell.test.mjs` (baru), `tests/staffDashboard.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `submitOrder(client, entryId, items)` memanggil RPC server `replace_order_items` dengan `p_items` berisi `menu_item_id`, `qty`, dan `note` tiap baris; tidak ada harga/total yang dikirim dari browser. RPC yang sudah ada di skema memvalidasi pemilik, status antrean, menu restoran, jumlah 1–30, dan **item Habis**, lalu menyimpan `orders` + `order_items` dengan `price_snapshot` dan total hitungan server.
- Halaman **Pesanan** menambah tombol **Kirim pesanan** (nonaktif saat mengirim), menampilkan error server sebagai alert, lalu mengosongkan keranjang dan menampilkan **Pesanan berhasil dikirim.** saat sukses.
- `CartContext` mendapat aksi `clearCart`.
- Dashboard staf: `fetchStaffDashboard` ikut mengambil `orders(note, total, order_items(qty, note, price_snapshot, menu_items(name)))`; `normalizeStaffEntry` memetakan pesanan ke `entry.order`; komponen `StaffOrderCell` menampilkan item, jumlah, catatan, dan total di kolom **Pesanan** kedua tabel (Antrean & Sedang Makan). Langganan real-time staf kini juga mendengarkan `orders` dan `order_items`.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **121 PASS / 0 FAIL**; `npm run build` sukses.
- E2E dua browser sekaligus (pelanggan 390×844 di `/r/salted/pesanan`, staf 1024×768 di `/staff`):
  - Menu uji: Kouign-Amann `Rp45.000` + Chocolate Soufflé `Rp65.000`; keranjang `3×` Kouign-Amann (catatan `Tanpa gula`) + `1×` Chocolate Soufflé, total `Rp200.000`; tombol **Kirim pesanan** aktif, peringatan Task 3 tampil.
  - **Item Habis:** menu Kouign-Amann diubah `is_available=false` lalu tombol diklik → server menolak, alert **`Menu Kouign-Amann sedang habis`** tampil, 2 item keranjang tetap ada, localStorage tetap, tombol kembali aktif; DB `orders.total=0`, `order_items` kosong; dashboard staf tetap `—`.
  - **Kirim sukses:** item dipulihkan, tombol diklik → **166 ms** muncul **Pesanan berhasil dikirim.**, keranjang kosong, localStorage `antre:cart:salted` hilang, tombol kirim hilang, tanpa alert/overflow/exception.
  - DB: `orders.total=200000`; `order_items`: Kouign-Amann `qty=3`, `note=Tanpa gula`, `price_snapshot=45000`; Chocolate Soufflé `qty=1`, `note=null`, `price_snapshot=65000`.
  - Dashboard staf (tanpa refresh) berubah dari `—` menjadi **`3× Kouign-Amann · Catatan: Tanpa gula · 1× Chocolate Soufflé · Total Rp200.000`** dalam **1,13 detik**; tanpa overflow (`1024 = 1024`).
  - Data uji dihapus; ketersediaan menu dipulihkan (hanya Almond Croissant yang Habis).

**Cara uji manual:**
1. Daftar antrean di `/r/salted`, tambah 2 item berbeda dari Menu (beri catatan pada salah satu), lalu buka tab **Pesanan**.
2. Buka `/staff` di jendela lain dan login; pastikan baris tamu tampil dengan kolom **Pesanan** `—`.
3. Di Supabase Table Editor, ubah salah satu menu yang ada di keranjang menjadi `is_available = false`, lalu klik **Kirim pesanan** di halaman pelanggan.
   - Harus muncul alert **`Menu <nama> sedang habis`**, keranjang tidak hilang, dan tabel `order_items` tetap kosong.
4. Kembalikan `is_available = true`, lalu klik **Kirim pesanan** lagi.
   - Harus muncul **Pesanan berhasil dikirim.**, keranjang kosong.
   - Cek `orders` dan `order_items`: jumlah, catatan, `price_snapshot`, dan total sesuai.
   - Di `/staff` tanpa refresh, kolom **Pesanan** menampilkan item, catatan, dan total.

## 2026-12-17 — US-09 · Task 3: kotak peringatan sebelum kirim (selesai)

**File:** `src/components/customer/OrderWarning.jsx` (baru), `src/pages/customer/OrdersPage.jsx`, `tests/orderWarning.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Komponen `OrderWarning` menampilkan kotak peringatan amber dengan ikon segitiga dan teks persis: **"Pesanan tidak dapat diubah atau dibatalkan setelah dikirim."**
- Ditempel di halaman **Pesanan** tepat setelah `CartSummary`, sebelum area tombol kirim (Task 4), dan hanya muncul saat keranjang berisi.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **115 PASS / 0 FAIL**; `npm run build` sukses.
- E2E ponsel 390×844 (keranjang 2 Butter Croissant, total `Rp64.000`):
  - Kotak peringatan tampil (`role="note"`, `aria-label="Peringatan sebelum kirim"`), teks persis muncul **1 kali**, berada di bawah ringkasan total, latar amber, lebar 358 px; tanpa overflow (`390 = 390`) atau exception.
  - Tanpa item: keadaan **Belum ada pesanan**, kotak peringatan dan **Bayar di kasir** tidak tampil; tanpa overflow.

**Cara uji manual:**
1. Isi keranjang dari menu lalu buka tab **Pesanan**.
2. Pastikan di bawah **Total harga / Bayar di kasir** tampil kotak kuning berisi **"Pesanan tidak dapat diubah atau dibatalkan setelah dikirim."**
3. Hapus semua item → kotak peringatan ikut hilang dan tampil **Belum ada pesanan**.

## 2026-12-17 — US-09 · Task 2: ubah/hapus item, total harga, dan "Bayar di kasir" (selesai)

**File:** `src/lib/cart.js`, `src/context/CartContext.jsx`, `src/components/customer/CartItemList.jsx`, `src/components/customer/CartSummary.jsx` (baru), `src/pages/customer/OrdersPage.jsx`, `tests/cart.test.mjs`, `tests/cartItems.test.mjs`, `tests/cartSummary.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Helper keranjang baru: `cartTotal` menjumlahkan `harga × jumlah`; `updateCartLineQuantity` mengubah jumlah baris (batas 1–30, tanpa mutasi array lama); `removeCartLine` menghapus baris berdasarkan posisi.
- `CartProvider` menyediakan `updateQuantity` dan `removeItem`; perubahan otomatis tersimpan ke localStorage lewat efek yang sudah ada.
- `CartItemList` menampilkan harga baris (`Rp64.000`), tombol `−` (nonaktif di jumlah 1), `+` (nonaktif di jumlah 30), dan tombol **Hapus** merah `#E53935`.
- `CartSummary` menampilkan **Total harga** dan tulisan **Bayar di kasir** di halaman Pesanan.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **114 PASS / 0 FAIL**; `npm run build` sukses.
- E2E ponsel 390×844:
  - Awal (`2×` Butter Croissant @Rp32.000 + `1×` Iced Americano @Rp28.000): total `Rp92.000`, ringkasan `Total harga Rp92.000 · Pembayaran · Bayar di kasir`, badge `3`, tanpa overflow/exception.
  - Klik `+` Butter Croissant → `3×`, harga baris `Rp96.000`, total `Rp124.000`, badge `4`, storage `quantity:3`; **reload** → tetap `3×` dan `Rp124.000`.
  - Klik `−` → kembali `2×` dan `Rp92.000`; tombol `−` Iced Americano `disabled` di jumlah 1 dan klik paksa tidak mengubah total.
  - **Hapus** Butter Croissant → tersisa Iced Americano `1×`, total `Rp28.000`, badge `1`.
  - **Hapus** item terakhir → keadaan kosong **Belum ada pesanan**, daftar/ringkasan/badge hilang, `localStorage` `antre:cart:salted` terhapus.

**Cara uji manual:**
1. Isi keranjang dari menu (mis. 2 Butter Croissant + 1 Iced Americano), lalu buka tab **Pesanan**.
2. Cek total harga dan tulisan **Bayar di kasir**.
3. Tekan `+` / `−` pada item: jumlah, harga baris, total, badge navbar ikut berubah; refresh halaman → perubahan tetap.
4. Tekan **Hapus** pada satu item → item hilang dan total menyesuaikan.
5. Hapus item terakhir → tampil **Belum ada pesanan**.

## 2026-12-17 — US-09 · Task 1: daftar item keranjang dengan jumlah dan catatan (selesai)

**File:** `src/components/customer/CartItemList.jsx` (baru), `src/pages/customer/OrdersPage.jsx`, `tests/cartItems.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Komponen `CartItemList` menampilkan daftar item keranjang: thumbnail/initial, nama, jumlah (`3×` dengan `aria-label="Jumlah 3"`), dan catatan item tepat di bawah nama (label **Catatan** + isi).
- Halaman **Pesanan** (`/r/salted/pesanan`) kini memakai `useCart()`: bila keranjang berisi, tampil kartu **Keranjang** dengan jumlah item (`4 item`) dan daftar item; bila kosong tetap ada keadaan kosong **Belum ada pesanan** + tombol **Lihat menu**.
- Tes SSR `tests/cartItems.test.mjs` memastikan nama, jumlah, catatan muncul sekali dan berada setelah nama.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **108 PASS / 0 FAIL**; `npm run build` sukses.
- E2E ponsel 390×844:
  - Keranjang berisi 2 item: **Butter Croissant** `3×` dengan `CATATAN Bungkus terpisah` di bawah nama (muncul sekali), **Iced Americano** `1×` tanpa catatan; badge `4 item`; navbar `Pesanan 4`; tanpa overflow (`390 = 390`), tanpa exception.
  - Keranjang dikosongkan: keadaan kosong **Belum ada pesanan** dan tautan **Lihat menu** ke `/r/salted/menu`.
  - Tambah item dari Menu lewat UI (lembar **Tambah ke keranjang**) lalu buka tab **Pesanan**: **Kouign-Amann** `1×` tampil, badge `1`, tanpa overflow.

**Cara uji manual:**
1. Buka `/r/salted/menu`, pilih item, atur jumlah dan isi catatan (mis. `Bungkus terpisah`), lalu tambahkan ke keranjang.
2. Buka tab **Pesanan** di navbar bawah.
3. Pastikan nama item, jumlah (`2×`), dan catatan tampil di bawah nama; badge jumlah item di navbar sesuai total.
4. Kosongkan keranjang (hapus storage browser atau nanti lewat tombol hapus) lalu buka tab **Pesanan**: harus tampil **Belum ada pesanan** dengan tombol **Lihat menu**.

## 2026-12-17 — US-16 · Task 4: uji tiga kondisi waktu (sebelum, tepat saat, sesudah) (selesai)

**File:** `tests/staffDashboard.test.mjs`, `docs/PROGRESS.md` (verifikasi; kode produk tidak berubah)

**Ringkasan:**
- Tes `canSkipCustomer` dipecah menjadi tiga kasus eksplisit: **sebelum tenggat** (`false`), **tepat saat tenggat** (`now === deadline` → `true`), dan **sesudah tenggat** (`true`) agar batas waktunya terdokumentasi jelas.
- Uji E2E mode waktu cepat (`app_config.arrive_minutes=1`) di browser staf 1024×768, alur nyata `call_customer` → tombol **Lewati pelanggan** → dialog → **Ya, lewati**.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **105 PASS / 0 FAIL**; `npm run build` sukses.
- **Sebelum tenggat:**
  - Sisa ±59 dtk (countdown `01:00`): tombol `disabled` abu-abu + keterangan **Aktif setelah hitung mundur selesai**; RPC `skip_customer` ditolak `"Belum melewati tenggat kedatangan"`; DB tetap `DIPANGGIL`.
  - Sisa ±1,5 dtk (countdown `00:03`): tombol masih `disabled` abu-abu; RPC tetap ditolak; DB tetap `DIPANGGIL`.
- **Tepat saat countdown selesai:** begitu countdown menampilkan `00:00`, tombol menjadi aktif/merah pada tick berikutnya (**888 ms** setelah `arrive_deadline_at`), keterangan hilang; latar merah `rgb(229, 57, 53)`, teks putih.
- **Sesudah tenggat** (+2,3 dtk): tombol tetap aktif merah; klik membuka dialog `Lewati A-186 · Uji US-16 Task4?` → **Ya, lewati** → dialog tertutup, baris hilang dalam **1,04 dtk**, DB `status=DILEWATI`, `end_reason=dilewati`.
- Tanpa overflow (`1024 = 1024`) atau exception; baris uji dibersihkan; `arrive_minutes=15`.

**Cara uji manual:**
1. Atur `app_config.arrive_minutes` ke `1`.
2. Buat antrean → konfirmasi kedatangan → staf panggil (`DIPANGGIL`); buka `/staff`.
3. **Sebelum:** saat hitung mundur masih berjalan, pastikan tombol **Lewati pelanggan** abu-abu, tidak bisa ditekan, ada keterangan **Aktif setelah hitung mundur selesai**.
4. **Tepat saat:** ketika hitung mundur tamu mencapai `00:00`, tombol berubah merah dan bisa ditekan tanpa refresh.
5. **Sesudah:** klik tombol → dialog menyebut nomor & nama → **Ya, lewati** → baris hilang dan status jadi `DILEWATI`.
6. Kembalikan `arrive_minutes` ke `15`.

## 2026-12-17 — US-16 · Task 3: penolakan server sebelum tenggat + sinkron layar pelanggan (selesai)

**File:** `docs/PROGRESS.md` (verifikasi; tidak ada perubahan kode produk — aturan server `skip_customer` sudah ada di migrasi dan `skipCustomer`/dialog dari Task 1–2 meneruskan error server; sinkron `DILEWATI` sudah ada dari US-07 Task 2)

**Ringkasan:**
- Memastikan RPC `skip_customer` menolak panggilan sebelum `arrive_deadline_at` dengan pesan `"Belum melewati tenggat kedatangan"` dan tidak mengubah baris (`DIPANGGIL`).
- Memastikan jalur UI staf (klik **Lewati pelanggan** → dialog **Lewati A-185 · Uji US-16 Task3?** → **Ya, lewati**) memicu perubahan real-time pada layar pelanggan yang sedang terbuka di rute lain: `CustomerLayout` menerima status `DILEWATI` lewat Realtime, membersihkan storage/entry, dan mengarahkan ke layar **Antrean dilewati**.
- Error server dari `skipCustomer` tetap tampil sebagai alert di dialog bila terjadi penolakan (perilaku dari Task 2, sudah ditutup tes unit).

**Bukti verifikasi:**
- Uji dua browser sekaligus (pelanggan 390×844 di `/r/salted/menu`, staf 1024×768 di `/staff`), alur nyata `call_customer` dengan `arrive_minutes=1`:
  - Sebelum tenggat (sisa ±59,6 dtk): `skip_customer` ditolak `"Belum melewati tenggat kedatangan"`, `data=null`, status DB tetap `DIPANGGIL`.
  - Sebelum skip, pelanggan di `/r/salted/menu` menampilkan sticky hijau `MEJA SIAP #A-185 · Tunjukkan layar ini ke pelayan Wajib tiba dalam 00:59`.
  - Setelah tenggat, staf klik **Lewati pelanggan** → dialog `Lewati A-185 · Uji US-16 Task3?` → **Ya, lewati** → layar pelanggan pindah ke `/r/salted/status` menampilkan **Antrean dilewati** + alasan + **Daftar Ulang** dalam **±1,3 detik** tanpa refresh; sticky/pop-up hilang, storage kosong, tanpa overflow (`390 = 390`), tanpa exception.
  - Tabel staf: baris hilang, dialog tertutup, tanpa alert, tanpa overflow (`1024 = 1024`); DB `status=DILEWATI`, `end_reason=dilewati`.
- Baris uji dibersihkan; `arrive_minutes=15`.

**Cara uji manual:**
1. Atur `app_config.arrive_minutes` ke `1`; buat antrean → konfirmasi kedatangan → staf panggil (`DIPANGGIL`); buka halaman pelanggan di Menu dan tutup pop-up Meja Siap sehingga sticky hijau tampil.
2. Sebelum hitung mundur habis, panggil RPC `skip_customer` langsung (mis. lewat Supabase SQL/JS): harus gagal dengan `"Belum melewati tenggat kedatangan"` dan status tetap `DIPANGGIL`.
3. Tunggu tenggat lewat, lalu di `/staff` tekan **Lewati pelanggan** → **Ya, lewati**.
4. Pastikan layar pelanggan berpindah sendiri ke halaman **Antrean dilewati** dengan tombol **Daftar Ulang**, sticky hilang; baris di tabel staf ikut hilang.
5. Kembalikan `arrive_minutes` ke `15`.

## 2026-12-17 — US-16 · Task 2: dialog konfirmasi "Lewati <nomor> · <nama>?" (selesai)

**File:** `src/lib/staffDashboard.js`, `src/components/staff/SkipCustomerDialog.jsx`, `src/pages/staff/StaffQueuePage.jsx`, `tests/staffDashboard.test.mjs`, `tests/skipCustomerDialog.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `skipCustomer(client, entryId)` yang memanggil RPC `skip_customer` dengan `p_queue_entry_id`; meneruskan pesan error server apa adanya (mis. `"Belum melewati tenggat kedatangan"`).
- Komponen baru `SkipCustomerDialog`: judul **`Lewati <nomor> · <nama>?`** yang diambil langsung dari entri baris (`displayNumber` + `name`), teks singkat alasan, tombol merah **Ya, lewati** dan tombol sekunder **Batal** (fokus awal di **Batal** untuk aksi aman). Escape menutup saat tidak mengirim, scroll dikunci, error server tampil di dalam dialog (`role="alert"`) dan dialog tetap terbuka.
- `StaffQueuePage` menyimpan `skipTarget`; tombol **Lewati pelanggan** membuka dialog; konfirmasi memanggil `skipCustomer`, menutup dialog, dan memuat ulang dashboard (baris `DIPANGGIL` hilang dari tabel Antrean).
- Tes unit `skipCustomer` (RPC + validasi input + error server) dan tes SSR dialog (judul sama dengan nomor/nama baris, label tombol, entri lain tidak bocor) ditulis lebih dulu (merah) lalu hijau.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **103 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser staf 1024×768 (alur nyata `call_customer`, `arrive_minutes=1`, tunggu tenggat):
  - Klik **Lewati pelanggan** → dialog `role="dialog"` tunggal, judul **`Lewati A-184 · Uji US-16 Task2?`** sama persis dengan nomor/nama baris tabel; tombol **Ya, lewati** dan **Batal**; fokus awal di **Batal**; scroll terkunci; tanpa alert; tanpa overflow (`1024 = 1024`).
  - Klik **Batal** → dialog tertutup, scroll pulih, tombol tetap aktif, status DB tetap `DIPANGGIL`.
  - Buka lagi → klik **Ya, lewati** → dialog tertutup, baris hilang dari tabel dalam **963 ms**, scroll pulih, DB `status=DILEWATI`, `end_reason=dilewati`; tanpa exception.
- Baris uji dibersihkan; `arrive_minutes=15`.

**Cara uji manual:**
1. Atur `app_config.arrive_minutes` ke `1`, buat antrean → konfirmasi kedatangan → staf panggil (`DIPANGGIL`).
2. Di `/staff`, tunggu tenggat lewat sampai tombol **Lewati pelanggan** merah, lalu klik.
3. Pastikan dialog menampilkan `Lewati <nomor> · <nama>?` sesuai baris, dengan tombol **Batal** dan **Ya, lewati**.
4. Tekan **Batal** → dialog tertutup tanpa mengubah status. Buka lagi, tekan **Ya, lewati** → baris hilang dari tabel Antrean (status jadi `DILEWATI`).
5. Kembalikan `arrive_minutes` ke `15`.

## 2026-12-17 — US-16 · Task 1: tombol "Lewati pelanggan" terkunci sampai tenggat (selesai)

**File:** `src/lib/staffDashboard.js`, `src/components/staff/StaffQueueTables.jsx`, `tests/staffDashboard.test.mjs`, `tests/staffSkipButton.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `SKIP_WAITING_REASON = 'Aktif setelah hitung mundur selesai'` dan `canSkipCustomer(entry, now)`: true hanya jika status `DIPANGGIL`, `arrive_deadline_at` valid, dan `now >= deadline` (tepat saat tenggat sudah dianggap aktif).
- Komponen `SkipButton` di `StaffQueueTables` untuk baris `DIPANGGIL`:
  - Sebelum tenggat: `disabled`, abu-abu (`bg-slate-100 text-slate-400`), keterangan **Aktif setelah hitung mundur selesai** di bawah tombol + `title`/`aria-label` yang sama.
  - Setelah tenggat: aktif, merah `#E53935` dengan teks putih, keterangan hilang.
  - Tick `setInterval` 1 detik agar tombol berubah aktif sendiri tanpa refresh saat tenggat lewat.
- Props `onSkip`/`skippingId` disiapkan di `StaffQueueTables`; aksi klik + dialog konfirmasi menyusul di Task 2.
- Tes unit `canSkipCustomer` (sebelum/tepat/sesudah tenggat, status lain, tenggat invalid) dan tes SSR `SkipButton` (disabled abu-abu + keterangan, aktif merah, tidak tampil untuk status selain `DIPANGGIL`) ditulis lebih dulu (merah) lalu hijau.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **99 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser staf 1024×768 (alur nyata `call_customer`, `arrive_minutes=1`):
  - Sebelum tenggat (sisa ±59 dtk): tombol **Lewati pelanggan** `disabled`, latar abu-abu `oklch(0.968 0.007 247.896)`, keterangan **Aktif setelah hitung mundur selesai**, aria-label `"Lewati Uji US-16 Task1 nonaktif. Aktif setelah hitung mundur selesai"`.
  - Setelah tenggat tanpa refresh: tombol aktif **569 ms** setelah `arrive_deadline_at` (tick berikutnya), latar merah `rgb(229, 57, 53)`, teks putih `rgb(255, 255, 255)`, keterangan hilang.
  - Tanpa overflow (`1024 = 1024`) atau exception; data uji dibersihkan; `arrive_minutes=15`.

**Cara uji manual:**
1. Atur `app_config.arrive_minutes` ke `1` (mode waktu cepat), buat antrean → konfirmasi kedatangan → staf panggil (`DIPANGGIL`).
2. Buka `/staff` di layar staf: tombol **Lewati pelanggan** abu-abu dan tidak bisa ditekan, ada keterangan **Aktif setelah hitung mundur selesai**.
3. Tunggu hitung mundur tamu habis: tombol berubah merah dan bisa ditekan tanpa refresh.
4. Kembalikan `arrive_minutes` ke `15` setelah uji.

## 2026-12-17 — US-07 · Task 3: layar "Selamat makan" saat `SEDANG_MAKAN` + sticky menghilang (selesai)

**File:** `src/components/customer/DiningScreen.jsx`, `src/pages/customer/CustomerLayout.jsx`, `tests/diningScreen.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Komponen baru `DiningScreen`: header Salted, judul **Selamat makan**, nomor antrean (`#A-...`), kartu **Ringkasan Pesanan** dengan keadaan kosong **Belum ada pesanan** / **Rincian pesanan akan tampil di sini.** (siap disambung data pesanan di US-09), kartu **Bayar di kasir**, dan tombol **Kembali ke Beranda**.
- `CustomerLayout` mendeteksi `queueState.status === 'ready'` dengan info berstatus `SEDANG_MAKAN`, lalu menampilkan `DiningScreen` global menggantikan `Outlet` — jadi layar muncul tanpa refresh dari rute pelanggan mana pun.
- Selama `SEDANG_MAKAN`, kartu sticky tidak dirender; dock/nav bawah juga disembunyikan saat layar makan tampil. Tombol **Kembali ke Beranda** menandai layar sudah dilihat untuk ID entri tersebut lalu mengarahkan ke `/r/salted`; sticky tetap tidak muncul.
- Penyimpanan ID antrean (`antre:queue:salted`) **tidak** dibersihkan pada `SEDANG_MAKAN` (berbeda dari status terminal) agar data entri/pesanan tetap tersedia untuk US-09 dan layar tetap bisa dimuat ulang selama makan.
- Tes SSR komponen baru untuk judul, ringkasan kosong, **Bayar di kasir**, nomor antrean, dan tombol (merah dulu sebelum komponen dibuat, lalu hijau).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **94 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 (alur nyata `call_customer` → `seat_customer`):
  - Sebelum duduk di `/r/salted/menu`: sticky hijau `MEJA SIAP #A-181 · Tunjukkan layar ini ke pelayan Wajib tiba dalam 15:00`.
  - Setelah `seat_customer` → `SEDANG_MAKAN`: dalam **328 ms** tanpa refresh tampil **Selamat makan**, **Antrean #A-181**, **Ringkasan Pesanan** → **Belum ada pesanan** / **Rincian pesanan akan tampil di sini.**, **Bayar di kasir**, tombol **Kembali ke Beranda**.
  - Tidak ada sticky (`section[data-status]`), navbar, dialog, atau toast; tanpa overflow (`390 = 390`) atau exception.
  - DB: `status=SEDANG_MAKAN`, `seated_at` terisi; storage ID antrean tetap ada untuk US-09.
  - Klik **Kembali ke Beranda** → landing `/r/salted` dengan form pendaftaran; layar makan hilang dan sticky tetap tidak muncul.
- Baris uji dibersihkan; `confirm_minutes=5`, `arrive_minutes=15`.

**Cara uji manual:**
1. Buat antrean → konfirmasi kedatangan → staf panggil (`DIPANGGIL`); tutup pop-up Meja Siap.
2. Staf tekan **Sudah duduk** (`seat_customer`) saat pelanggan membuka Menu/Pesanan/Status.
3. Pastikan tanpa refresh layar berubah menjadi **Selamat makan** dengan ringkasan pesanan kosong, teks **Bayar di kasir**, dan tombol **Kembali ke Beranda**; sticky hijau menghilang.
4. Tekan **Kembali ke Beranda** → kembali ke landing `/r/salted`; sticky tetap tidak muncul.

## 2026-12-17 — US-07 · Task 2: layar "Antrean dilewati" + sticky menghilang (selesai)

**File:** `src/lib/arrival.js`, `src/pages/customer/CustomerLayout.jsx`, `src/pages/customer/QueueStatusPage.jsx`, `tests/arrival.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `getQueueEndedScreen('DILEWATI')` mengembalikan judul **Antrean dilewati** dan alasan singkat **"Kamu tidak hadir saat dipanggil, sehingga antreanmu dilewati."**; `EndedState` yang sudah ada menampilkannya dengan tombol **Daftar Ulang** ke `/r/salted` (plus **Lihat menu**).
- Karena staf bisa melewati pelanggan saat pelanggan sedang di halaman mana pun, `CustomerLayout.handleQueueEnded` kini mengarahkan status `DILEWATI` ke `/r/salted/status` dengan `state.endedStatus` (replace) sekaligus membersihkan storage/entry; sticky/dock langsung hilang.
- `QueueStatusPage` membaca `location.state.endedStatus` sehingga layar hasil tetap tampil meskipun `entryId` sudah dibersihkan; setelah **Daftar Ulang**, state rute hilang dan landing tampil normal.
- Status `DILEWATI` memang sudah terminal di `queueStatus.js`, jadi storage dibersihkan dan tidak ada toast ganda (`getQueueEndedNotice('DILEWATI') === ''`).
- Tes unit `getQueueEndedScreen` ditambah untuk `DILEWATI` (merah dulu sebelum implementasi, lalu hijau).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **93 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 (alur nyata staf `call_customer` → `skip_customer`, `arrive_minutes=1`):
  - Di `/r/salted/menu` sebelum skip: sticky hijau `MEJA SIAP #A-180 · Tunjukkan layar ini ke pelayan Wajib tiba dalam 00:59`.
  - Setelah `skip_customer` → `"Pelanggan dilewati"`: dalam **567 ms** tampilan pindah ke `/r/salted/status` menampilkan **Antrean dilewati**, alasan **"Kamu tidak hadir saat dipanggil, sehingga antreanmu dilewati."**, tombol **Daftar Ulang** (`href="/r/salted"`).
  - Sticky/pop-up tidak ada; storage kosong; tanpa toast; body scroll normal; tanpa overflow (`390 = 390`) atau exception.
  - DB: `status=DILEWATI`, `end_reason=dilewati`.
  - Klik **Daftar Ulang** → landing `/r/salted`; sticky tidak muncul, storage tetap kosong.
- `arrive_minutes` dikembalikan ke `15`; baris uji dibersihkan.

**Cara uji manual:**
1. Buat antrean → konfirmasi kedatangan → staf tekan **Dipanggil**; tutup pop-up Meja Siap sehingga sticky hijau tampil di halaman Menu.
2. Untuk menguji cepat, perkecil `arrive_minutes` di `app_config` (mis. 1) sebelum memanggil, tunggu tenggat lewat, lalu staf tekan aksi **Lewati**/panggil RPC `skip_customer` (atau tunggu 15 menit dengan config normal).
3. Pastikan tanpa refresh layar berubah menjadi **Antrean dilewati** beserta alasan singkat; sticky hijau menghilang dan storage browser kosong.
4. Tekan **Daftar Ulang** → kembali ke landing `/r/salted` tanpa sticky.

## 2026-12-17 — US-07 · Task 1: pop-up meja siap global + sticky hijau (selesai)

**File:** `src/lib/arrival.js`, `src/components/customer/TableReadyPopup.jsx`, `src/components/customer/QueueStatusCard.jsx`, `src/pages/customer/CustomerLayout.jsx`, `tests/arrival.test.mjs`, `tests/tableReadyPopup.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `shouldShowTableReadyPopup(info)`: true hanya saat status `DIPANGGIL` dan `arriveDeadlineAt` dari server tersedia.
- Komponen baru `TableReadyPopup`: modal global ringkas berisi judul **Meja Siap!**, nomor antrean besar (`#A-...`), satu instruksi **Tunjukkan layar ini ke pelayan**, dan hitung mundur dari `arrive_deadline_at` dengan label **Wajib tiba dalam** (tanpa paragraf tambahan, tanpa badge status, tanpa tombol teks lain; hanya tombol tutup ikon X + Escape). Scroll dikunci selama pop-up terbuka.
- `CustomerLayout` merender `TableReadyPopup` di rute pelanggan mana pun; saat pop-up terbuka, kartu sticky disembunyikan sementara agar nomor/instruksi/hitung mundur tidak tampil ganda di belakang modal. Setelah ditutup, pop-up tidak muncul lagi untuk entri yang sama sampai halaman dimuat ulang.
- `QueueStatusCard` punya tampilan khusus `DIPANGGIL` sesuai desain C9: kartu bernuansa hijau (`#F4FBF5`, border `#43A047`), pill **MEJA SIAP** hijau, nomor antrean, teks **· Tunjukkan layar ini ke pelayan**, dan baris **Wajib tiba dalam 14:59**.
- Tidak ada toast/notifikasi tambahan untuk `DIPANGGIL`; `getQueueEndedNotice` tidak diubah.
- Tes unit baru untuk helper `shouldShowTableReadyPopup` dan tes SSR komponen `TableReadyPopup` (judul, nomor, satu instruksi, timer, tanpa teks konfirmasi/batal) — merah dulu sebelum implementasi, lalu hijau.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **93 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 (alur nyata `confirm_arrival` → staf `call_customer` → real-time):
  - Pop-up muncul **604 ms** setelah `call_customer` tanpa refresh. Isi: `Meja Siap! #A-178 Tunjukkan layar ini ke pelayan Wajib tiba dalam 15:00`; jumlah instruksi **1**, jumlah teks `Meja Siap` **1**, satu dialog, tanpa toast, sticky tidak dirender di belakang modal; scroll terkunci; tanpa overflow (`390 = 390`).
  - `arrive_deadline_at` server = panggilan + **900 detik**; timer turun `15:00 → 14:58`.
  - Tutup lewat X → pop-up hilang, scroll pulih, sticky hijau tampil: `MEJA SIAP #A-178 · Tunjukkan layar ini ke pelayan Wajib tiba dalam 14:57`, latar `rgb(244, 251, 245)`, border hijau, timer turun `14:57 → 14:55`.
  - Pindah SPA ke `/r/salted/pesanan`: sticky hijau tetap ada dan hitung mundur berjalan; pop-up yang sudah ditutup tidak muncul lagi.
  - Buka `/r/salted/status` (muat ulang): pop-up muncul lagi di halaman status tanpa sticky ganda; Escape menutup pop-up dan memulihkan scroll.
  - Tanpa exception; baris uji dibersihkan; `confirm_minutes=5`, `arrive_minutes=15`.

**Cara uji manual:**
1. Buat antrean, konfirmasi kedatangan, lalu dari dashboard staf tekan **Dipanggil** (atau ubah status ke `DIPANGGIL` lewat alur staf) saat halaman pelanggan terbuka di Menu/Pesanan.
2. Pastikan pop-up **Meja Siap!** muncul tanpa refresh dengan nomor antrean, satu instruksi, dan hitung mundur ±15:00 yang berjalan.
3. Tutup pop-up (X/Escape) → sticky hijau **MEJA SIAP** tampil dengan nomor, instruksi, dan hitung mundur; pindah tab Menu/Pesanan → sticky tetap ada.
4. Muat ulang `/r/salted/status` → pop-up muncul di halaman status; tekan Escape → kembali ke detail status tanpa pop-up.

## 2026-12-17 — US-06 · Task 3: layar hasil "Antrean dibatalkan" dan "Dibatalkan otomatis" (selesai)

**File:** `src/lib/arrival.js`, `src/hooks/useQueueStatus.js`, `src/pages/customer/QueueStatusPage.jsx`, `tests/arrival.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `getQueueEndedScreen(status)` di `arrival.js`: `DIBATALKAN` → judul **Antrean dibatalkan** + alasan pelanggan membatalkan; `DIBATALKAN_OTOMATIS` → judul **Dibatalkan otomatis** + alasan waktu konfirmasi habis; status akhir lain/`null` → `null`.
- `useQueueStatus` menyimpan `endedStatus` saat status terminal terdeteksi (tanpa mengubah perilaku `onEnded`, pembersihan storage, atau real-time).
- `QueueStatusPage` memakai `EndedState` dinamis: layar khusus untuk dua status batal dengan tombol **Daftar Ulang** ke `/r/salted`; status akhir lain tetap memakai layar generik **Antrean sudah berakhir** / **Daftar antrean baru**. Dialog batal hanya dirender saat status halaman masih `ready`.
- Tes unit `getQueueEndedScreen` (merah dulu sebelum helper dibuat, lalu hijau).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **91 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 — batal manual dari detail:
  - Layar **Antrean dibatalkan** + alasan **"Kamu membatalkan antrean ini. Nomor antrean tidak berlaku lagi."**, tombol **Daftar Ulang** (`href="/r/salted"`), tanpa tombol batal.
  - DB `DIBATALKAN` / `dibatalkan_pelanggan`; storage kosong; dock sticky dan navbar tidak ada; scroll pulih; tanpa overflow (`390 = 390`) atau exception.
  - Klik **Daftar Ulang** → landing `/r/salted`, storage tetap kosong, sticky tidak muncul, tanpa overflow.
- Uji browser ponsel 390×844 — batal otomatis (`confirm_minutes=1`, tunggu tenggat, `job_cancel_expired` → `1`):
  - Pop-up konfirmasi tertutup; layar **Dibatalkan otomatis** + alasan **"Waktu konfirmasi habis sebelum kamu mengonfirmasi kedatangan, jadi antrean dibatalkan otomatis."**, tombol **Daftar Ulang** (`href="/r/salted"`), toast **"Waktu konfirmasi habis. Antrean dibatalkan otomatis."**.
  - DB `DIBATALKAN_OTOMATIS` / `konfirmasi_lewat`; storage kosong; dock sticky dan navbar tidak ada; body scroll pulih; tanpa overflow/exception.
- `confirm_minutes` dikembalikan ke `5`; baris uji dibersihkan.

**Cara uji manual:**
1. Buat antrean `MENUNGGU`/`KONFIRMASI`, buka `/r/salted/status`, tekan **Batalkan Antrean** → **Ya, batalkan**.
2. Pastikan muncul layar **Antrean dibatalkan** beserta alasannya dan tombol **Daftar Ulang**.
3. Tekan **Daftar Ulang** → kembali ke `/r/salted`; kartu sticky antrean tidak muncul lagi dan storage browser kosong.
4. Untuk batal otomatis: buat antrean `KONFIRMASI`, biarkan pop-up terbuka sampai waktu konfirmasi habis (atau percepat `confirm_minutes` + panggil `job_cancel_expired()` di SQL editor) → layar berubah menjadi **Dibatalkan otomatis** dengan alasan waktu konfirmasi habis, pop-up tertutup, dan **Daftar Ulang** tersedia.

## 2026-12-17 — US-06 · Task 2: aksi batal ke `cancel_queue` + tombol batal hilang setelah `TERKONFIRMASI` (selesai)

**File:** `src/lib/queueStatus.js`, `src/pages/customer/QueueStatusPage.jsx`, `tests/queueStatus.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah `canCustomerCancelQueue(status)` di `queueStatus.js`: hanya `MENUNGGU` dan `KONFIRMASI` yang boleh menampilkan tombol batal; status lain (`TERKONFIRMASI`, `DIPANGGIL`, `SEDANG_MAKAN`, terminal, kosong) `false`.
- `QueueStatusPage` memakai helper tersebut untuk visibilitas tombol **Batalkan Antrean**, menggantikan pengecekan inline.
- Server tidak diubah: RPC `cancel_queue` + trigger `validate_queue_transition` sudah menjadi penjaga akhir (hanya pemilik, hanya dari `MENUNGGU`/`KONFIRMASI`, error `42501` untuk status lain).
- Tes unit baru untuk helper aturan batal (merah dulu, lalu hijau).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **90 PASS / 0 FAIL**; `npm run build` sukses.
- Uji RPC server nyata (sesi anonim pelanggan + Supabase):
  - Batal dari `MENUNGGU`: RPC mengembalikan `"Antrean dibatalkan"`, DB `DIBATALKAN` / `dibatalkan_pelanggan`.
  - Batal dari `KONFIRMASI`: RPC mengembalikan `"Antrean dibatalkan"`, DB `DIBATALKAN` / `dibatalkan_pelanggan`.
  - Batal dari `TERKONFIRMASI`: ditolak dengan pesan server **"Tidak dapat membatalkan antrean saat status TERKONFIRMASI"**; DB tetap `TERKONFIRMASI`, `end_reason = null`.
- Uji browser ponsel 390×844 (`/r/salted/status`):
  - Antrean `KONFIRMASI`: pop-up + tombol **Batalkan Antrean** di detail terlihat dan aktif; setelah pop-up ditutup, tombol detail tetap aktif.
  - Setelah `confirm_arrival` sukses menjadi `TERKONFIRMASI`: status detail berubah **Terkonfirmasi** tanpa refresh, tombol **Batalkan Antrean** hilang (tidak ada tombol berteks "Batalkan" di halaman), pop-up tidak muncul.
  - Reload halaman: tombol batal tetap tidak ada; tanpa overflow (`390 = 390`), tanpa exception.
- Baris uji dibersihkan.

**Cara uji manual:**
1. Buat antrean `MENUNGGU` atau `KONFIRMASI`, buka `/r/salted/status`, tekan **Batalkan Antrean** → **Ya, batalkan** → status DB menjadi `DIBATALKAN`.
2. Buat antrean `KONFIRMASI`, konfirmasi kedatangan lewat pop-up atau detail → halaman detail menampilkan **Terkonfirmasi** dan tombol **Batalkan Antrean** hilang; reload tetap tidak ada.
3. Untuk menguji penolakan server, panggil RPC `cancel_queue` dengan sesi pelanggan yang sama saat status `TERKONFIRMASI` (mis. lewat klien Supabase) → ditolak dengan pesan **"Tidak dapat membatalkan antrean saat status TERKONFIRMASI"**, status DB tidak berubah.

## 2026-12-17 — US-06 · Task 1: dialog "Batalkan antrean?" dari detail dan pop-up (selesai)

**File:** `src/components/customer/CancelQueueDialog.jsx`, `src/pages/customer/QueueStatusPage.jsx`, `tests/cancelQueueDialog.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Label tombol dialog disesuaikan dengan spesifikasi: **Ya, batalkan** (loading: **Membatalkan…**) dan **Tidak, tetap antre** (fokus awal, menutup dialog / Escape); judul tetap **Batalkan antrean?**.
- `QueueStatusPage` (`/r/salted/status`, detail dari sticky): tombol **Batalkan Antrean** kini aktif dan membuka `CancelQueueDialog` dengan nomor antrean; tombol hanya dirender untuk status `MENUNGGU`/`KONFIRMASI`.
- `onConfirm` di halaman detail memanggil `cancelQueue`, menutup dialog, lalu `refresh()` hook status; layout lewat real-time ikut membersihkan storage dan menampilkan toast. Hasil sementara masih memakai layar generik **"Antrean sudah berakhir"** (layar khusus Task 3).
- Pop-up US-05 sudah memakai komponen dialog yang sama, jadi label tombol otomatis ikut berubah.
- Tes komponen baru `tests/cancelQueueDialog.test.mjs` memakai SSR Vite + `react-dom/server` untuk memeriksa judul dan label tombol (merah dulu sebelum perubahan label, lalu hijau).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **89 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 — detail sticky (`MENUNGGU`):
  - Tombol **Batalkan Antrean** aktif (sebelumnya `disabled`), klik → dialog `Batalkan antrean?` dengan tombol **Ya, batalkan** dan **Tidak, tetap antre**; fokus awal di **Tidak, tetap antre**; tanpa overflow.
  - Klik **Tidak, tetap antre** → dialog hilang, DB tetap `MENUNGGU`, tombol batal masih ada, scroll pulih.
  - Klik **Batalkan Antrean** → **Ya, batalkan** → dialog hilang dalam **323 ms**, DB `DIBATALKAN` / `dibatalkan_pelanggan`, storage kosong, body scroll pulih, tanpa overflow/exception.
- Uji browser ponsel 390×844 — pop-up US-05 (`KONFIRMASI`):
  - Klik **Batalkan antrean** di pop-up → dialog muncul di atas pop-up dengan label dan fokus yang sama.
  - **Tidak, tetap antre** → dialog hilang, pop-up tetap, DB `KONFIRMASI`, body tetap terkunci.
  - Buka lagi → **Ya, batalkan** → pop-up/dialog/dock/navbar hilang dalam **475 ms**, DB `DIBATALKAN` / `dibatalkan_pelanggan`, storage kosong, toast **"Antrean berhasil dibatalkan."**, body scroll pulih, tanpa overflow/exception.
- Baris uji dibersihkan.

**Cara uji manual:**
1. Buat antrean `MENUNGGU` (atau `KONFIRMASI` lalu tutup pop-up), ketuk sticky untuk membuka `/r/salted/status`.
2. Tekan **Batalkan Antrean** → dialog **Batalkan antrean?** muncul dengan **Ya, batalkan** dan **Tidak, tetap antre**.
3. Tekan **Tidak, tetap antre** atau Escape → dialog tutup, antrean tetap di DB.
4. Buka dialog lagi → **Ya, batalkan** → dialog tertutup, DB menjadi `DIBATALKAN`, storage browser kosong, halaman bisa digulir.
5. Dengan antrean `KONFIRMASI`, buka `/r/salted/menu` → pop-up muncul → **Batalkan antrean** → dialog yang sama dengan label baru.

## 2026-12-17 — US-05 · Task 4: tombol batal + penanganan waktu habis `DIBATALKAN_OTOMATIS` (selesai)

**File:** `src/lib/queue.js`, `src/lib/arrival.js`, `src/lib/scrollLock.js`, `src/components/customer/CancelQueueDialog.jsx`, `src/components/customer/ArrivalConfirmPopup.jsx`, `src/hooks/useQueueStatus.js`, `src/pages/customer/CustomerLayout.jsx`, `src/pages/customer/MenuPage.jsx`, `src/pages/customer/QueueStatusPage.jsx`, `tests/queue.test.mjs`, `tests/arrival.test.mjs`, `tests/scrollLock.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `cancelQueue(client, entryId)` memanggil RPC `cancel_queue` dan meneruskan pesan error server.
- Karena dialog US-06 belum ada, dibuat komponen reusable `CancelQueueDialog`: dialog konfirmasi destruktif **"Batalkan antrean?"** (nomor antrean, peringatan tidak dapat diurungkan, tombol **Ya, batalkan antrean** dengan loading, tombol **Kembali** sebagai fokus awal, error server, Escape menutup dialog).
- Tombol **Batalkan antrean** di pop-up kini membuka dialog tersebut; setelah sukses layout langsung membersihkan ID antrean, menutup pop-up/dock, dan menampilkan toast **"Antrean berhasil dibatalkan."**
- `lockBodyScroll()` ber-ref-count menggantikan pengelolaan `overflow` manual di pop-up dan dialog, sehingga kunci scroll aman saat dua modal bertumpuk (bug scroll terkunci setelah batal sudah diperbaiki).
- `useQueueStatus` meneruskan status akhir ke `onEnded`; `getQueueEndedNotice(status)` menampilkan toast **"Waktu konfirmasi habis. Antrean dibatalkan otomatis."** saat server mengubah status menjadi `DIBATALKAN_OTOMATIS`.
- `MenuPage` kini memakai `queueState` dari `CustomerLayout` lewat Outlet context (bukan fetch + channel real-time sendiri), sehingga kartu antrean di Menu langsung hilang dan berganti state kosong saat antrean dibatalkan manual maupun otomatis; tidak ada lagi channel ganda per pelanggan.
- `QueueStatusPage`: tombol **Batalkan Antrean** placeholder kini hanya dirender untuk status `MENUNGGU`/`KONFIRMASI` (hilang setelah `TERKONFIRMASI`).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **88 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 — batal manual:
  - Klik **Batalkan antrean** di pop-up → dialog `Batalkan antrean?` muncul di atas pop-up (2 dialog), fokus awal di **Kembali**, tanpa overflow.
  - Escape hanya menutup dialog batal; pop-up tetap, status DB masih `KONFIRMASI`.
  - Klik **Ya, batalkan antrean** → pop-up + dialog + dock + navbar hilang dalam **351 ms**, `localStorage['antre:queue:salted']` kosong, toast `Antrean berhasil dibatalkan.`, `document.body.style.overflow` kembali kosong; DB `DIBATALKAN` / `dibatalkan_pelanggan`; tanpa exception.
  - Di `/r/salted/menu`: setelah batal, kartu antrean Menu ikut hilang (609 ms) dan berganti pesan **"Belum ada antrean tersimpan"**, body scroll pulih.
- Uji browser ponsel 390×844 — waktu habis (mode cepat):
  - `app_config.confirm_minutes` sementara diubah `5 → 1`, status diubah sistem ke `KONFIRMASI` (tenggat server ±60 detik).
  - Sebelum job: pop-up & sticky di `/r/salted/pesanan` sama-sama `00:00`.
  - `job_cancel_expired()` mengembalikan `1`; **608 ms** kemudian pop-up, dock, dan navbar hilang, storage kosong, toast `Waktu konfirmasi habis. Antrean dibatalkan otomatis.`, tanpa overflow.
  - DB `DIBATALKAN_OTOMATIS` / `konfirmasi_lewat`; konfigurasi dikembalikan ke `confirm_minutes = 5`; baris uji dibersihkan.
  - Di `/r/salted/menu`: perubahan server ke `DIBATALKAN_OTOMATIS` membuat pop-up, kartu Menu, dock, dan navbar hilang dalam **538 ms**, storage kosong, toast waktu habis muncul, tanpa overflow/exception.
- Unit test baru: `cancelQueue` (sukses/error), `getQueueEndedNotice`, dan kunci scroll bersarang.

**Cara uji manual:**
1. Dengan antrean `KONFIRMASI`, buka `/r/salted/menu` → pop-up muncul.
2. Tekan **Batalkan antrean** → dialog konfirmasi muncul; tekan **Kembali** atau Escape → kembali ke pop-up tanpa membatalkan.
3. Tekan **Batalkan antrean** lagi lalu **Ya, batalkan antrean** → pop-up dan dock hilang, muncul toast "Antrean berhasil dibatalkan.", halaman bisa digulir normal.
4. Untuk waktu habis: percepat `confirm_minutes` di `app_config` (mis. 1 menit), buat antrean mencapai `KONFIRMASI`, biarkan sampai `00:00`, lalu jalankan `select public.job_cancel_expired();` (atau tunggu cron) → tanpa refresh pop-up/dock hilang, muncul toast "Waktu konfirmasi habis. Antrean dibatalkan otomatis.", status DB `DIBATALKAN_OTOMATIS`.

## 2026-12-17 — US-05 · Task 3: tombol konfirmasi memanggil `confirm_arrival` (KONFIRMASI → TERKONFIRMASI) (selesai)

**File:** `src/lib/queue.js`, `src/hooks/useQueueStatus.js`, `src/pages/customer/CustomerLayout.jsx`, `src/components/customer/ArrivalConfirmPopup.jsx`, `src/pages/customer/MenuPage.jsx`, `tests/queue.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `confirmArrival(client, entryId)` memanggil RPC `confirm_arrival` dengan `p_queue_entry_id`, meneruskan pesan error server (mis. "Batas waktu konfirmasi sudah lewat"), dan menolak respons kosong.
- `useQueueStatus` mendapat `refresh()` untuk memuat ulang data tanpa menampilkan skeleton; dipanggil setelah RPC sukses agar status langsung berubah tanpa menunggu event real-time.
- `CustomerLayout` meneruskan `handleConfirmArrival` ke `ArrivalConfirmPopup`; pop-up hanya tampil saat status hook `ready`.
- `ArrivalConfirmPopup`: tombol berubah menjadi **Mengonfirmasi…** dan nonaktif saat proses; error server tampil di kotak `role="alert"`; saat sukses pop-up tertutup sehingga tombol **Batalkan antrean** ikut hilang.
- `MenuPage` kini berlangganan `subscribeToQueueEntry` sehingga kartu antrean di halaman Menu ikut berubah biru setelah konfirmasi (sebelumnya hanya sticky yang real-time).

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **83 PASS / 0 FAIL** (2 tes baru untuk `confirmArrival`); `npm run build` sukses.
- Uji browser ponsel 390×844:
  - Sebelum: pop-up `KONFIRMASI` dengan timer `04:59`, sticky border amber `rgb(245, 166, 35)`, tombol **Batalkan antrean** ada di pop-up.
  - Klik **Konfirmasi Kedatangan** → database `status = TERKONFIRMASI`, `end_reason = null`.
  - Pop-up tertutup, sticky berubah `TERKONFIRMASI` dengan border biru `rgb(74, 144, 217)`; kartu antrean Menu ikut `TERKONFIRMASI` biru; tidak ada tombol **Batalkan antrean** tersisa; scroll body pulih; tanpa overflow (`390 = 390`); tidak ada exception.
  - Waktu dari klik sampai sticky + kartu Menu sinkron: **±1,66 detik** (sticky saja **461 ms** pada pengukuran terpisah).
- Baris antrean uji sudah dibersihkan.

**Cara uji manual:**
1. Dengan antrean `KONFIRMASI`, buka `/r/salted/menu` → pop-up muncul.
2. Tekan **Konfirmasi Kedatangan** → tombol berubah "Mengonfirmasi…" sesaat.
3. Setelah selesai: pop-up dan tombol **Batalkan antrean** hilang; sticky serta kartu di halaman Menu berubah biru **Terkonfirmasi** tanpa refresh.
4. Cek di dashboard staf: baris pelanggan berubah status menjadi **Terkonfirmasi**.
5. Coba konfirmasi setelah tenggat lewat (atau lewat RPC langsung) → pesan error server tampil di pop-up, pop-up tidak menutup.

## 2026-12-17 — US-05 · Task 2: hitung mundur dari `confirm_deadline_at` + tutup pop-up mengecil ke sticky amber (selesai)

**File:** `docs/CHANGELOG.md`, `docs/PROGRESS.md`

**Ringkasan:**
- Tidak ada perubahan kode produksi; perilaku Task 2 sudah dipenuhi implementasi Task 1 dan `Countdown` yang ada.
- Pop-up memakai `confirmDeadlineAt` dari server (`confirm_deadline_at`, diisi trigger `now() + confirm_minutes` = 5 menit) sebagai satu-satunya sumber hitung mundur; tidak ada timer 5 menit hardcoded di tampilan.
- Tombol tutup (X / Escape) menyembunyikan modal (mengecil) dan membuka kunci scroll; sticky `KONFIRMASI` berwarna amber (`#F5A623`) tetap tampil dengan `Countdown` sendiri yang terus berjalan. State "dismissed" bertahan saat pindah tab SPA.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **81 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 dengan `confirm_deadline_at` dari server (`22:43:40 UTC`):
  - Pop-up muncul dengan timer **05:00**; sisa waktu dari deadline server ±**299 detik** (cocok, bukan angka tetap).
  - Klik tutup: pop-up hilang dalam **1 ms**, scroll body pulih, sticky `KONFIRMASI` border amber `rgb(245, 166, 35)` tampil `Konfirmasi dalam 05:00 #A-154`.
  - Setelah 2,2 detik: timer sticky turun ke **04:58** (turun 2 detik, tidak berhenti).
  - Pindah SPA ke `/r/salted/pesanan`: pop-up tetap tertutup, sticky amber tetap ada, timer turun `04:59 → 04:57` setelah 2,2 detik, tanpa overflow (`390 = 390`).
- Baris antrean uji sudah dibersihkan.

**Cara uji manual:**
1. Dengan antrean berstatus `KONFIRMASI`, buka `/r/salted/menu` → pop-up menampilkan hitung mundur ±05:00.
2. Tekan X (atau Escape) → pop-up mengecil; sticky amber `KONFIRMASI` tampil dengan hitung mundur yang terus turun tiap detik.
3. Pindah ke tab **Pesanan** → pop-up tetap tertutup dan sticky amber tetap menghitung mundur.
4. Bandingkan sisa waktu dengan `confirm_deadline_at` di database (server) — selisihnya sesuai.

## 2026-12-17 — US-05 · Task 1: pop-up global konfirmasi kedatangan saat status KONFIRMASI (selesai)

**File:** `src/lib/arrival.js`, `src/components/customer/ArrivalConfirmPopup.jsx`, `src/pages/customer/CustomerLayout.jsx`, `src/components/customer/QueueStatusCard.jsx`, `tests/arrival.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `shouldShowArrivalPopup(info)` hanya bernilai true saat status `KONFIRMASI` dan `confirmDeadlineAt` dari server tersedia.
- `ArrivalConfirmPopup` adalah dialog modal global berisi judul **"Giliran hampir tiba!"**, satu kalimat penjelasan, badge status + nomor antrean, hitung mundur dari `confirm_deadline_at`, tombol utama **Konfirmasi Kedatangan**, tombol **Batalkan antrean**, dan tombol tutup (X / Escape). Selama terbuka, scroll halaman dikunci dan fokus awal di tombol konfirmasi.
- `CustomerLayout` mengangkat state `useQueueStatus` ke level layout dan membagikannya ke `QueueStatusCard`, sehingga pop-up dapat dirender di rute pelanggan mana pun tanpa langganan ganda.
- Tombol konfirmasi/batal masih berupa callback kosong (`onConfirm`/`onCancel`) — fungsi server dikerjakan di Task 3–4. Tombol tutup baru menyembunyikan pop-up; sticky amber + hitung mundur sudah tetap berjalan (perilaku pengecilan penuh di Task 2).
- `QueueStatusCard` kini menerima `queueState` dari layout, bukan membuat hook sendiri.

**Bukti verifikasi:**
- `npm run lint` bersih; `npm run test:unit` **81 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 dengan status server `KONFIRMASI` (`confirm_deadline_at` terisi):
  - `/r/salted/menu`: pop-up muncul otomatis dalam **568 ms**, judul, penjelasan, badge `KONFIRMASI`, `#A-153`, tombol `Konfirmasi Kedatangan`, `Batalkan antrean`, dan tombol tutup tampil; timer `04:59` berjalan ke `04:58`; scroll terkunci; tanpa overflow (`390 = 390`).
  - `/r/salted/pesanan`: pop-up muncul otomatis dalam **191 ms**, timer `04:58`, tombol sama.
  - Klik tutup: pop-up hilang (0 ms), scroll pulih, sticky tetap `KONFIRMASI` dengan border amber `rgb(245, 166, 35)` dan teks `Konfirmasi dalam 04:58`, timer sticky berjalan ke `04:57`.
  - Escape saat pop-up dibuka ulang menutup pop-up dalam **4 ms**; tidak ada exception.
- Baris antrean uji sudah dibersihkan.

**Cara uji manual:**
1. Daftar/masuk sebagai pelanggan, lalu ubah status antrean uji ke `KONFIRMASI` dengan `confirm_deadline_at` di server (atau tunggu scheduler).
2. Buka `/r/salted/menu` → pop-up **"Giliran hampir tiba!"** muncul otomatis dengan hitung mundur 5 menit.
3. Pindah ke `/r/salted/pesanan` → pop-up tetap muncul otomatis.
4. Tekan X atau Escape → pop-up tertutup, sticky amber tetap menampilkan hitung mundur yang terus berjalan.

## 2026-12-17 — Perbaikan bug: sticky status & navbar bawah tampil tanpa refresh setelah daftar (selesai)

**File:** `src/pages/customer/CustomerLayout.jsx`, `src/pages/customer/CustomerPage.jsx`, `docs/PROGRESS.md`

**Penyebab:**
- `CustomerLayout` membaca ID antrean dari `localStorage` hanya sekali lewat `useState(() => readQueueEntryId())`.
- Layout tidak dipasang ulang saat pindah rute, jadi setelah `CustomerPage` menyimpan ID lalu `navigate('/r/salted/menu')`, state `entryId` di layout masih kosong → `showDock` tetap `false` sampai halaman di-refresh.

**Perbaikan:**
- `CustomerLayout` mengirim callback `onQueueRegistered` lewat `<Outlet context={...}>`; callback memperbarui `entryId` di layout.
- `CustomerPage` memanggil `outletContext?.onQueueRegistered?.(entry.id)` tepat setelah `saveQueueEntryId(entry.id)` dan sebelum pindah ke halaman Menu.
- Tidak ada perubahan pada real-time, penyimpanan browser, atau tampilan; dock langsung dirender tanpa refresh.

**Bukti verifikasi:**
- `npm run lint` bersih (tanpa warning); `npm run test:unit` **80 PASS / 0 FAIL**; `npm run build` sukses.
- Uji browser ponsel 390×844 alur pendaftaran penuh dari `/r/salted`:
  - Sebelum submit: tidak ada dock/nav, `localStorage` kosong.
  - Isi nama + WhatsApp, klik **Gabung Antrean** → pindah ke `/r/salted/menu` setelah ±**1000 ms**.
  - Sticky status (`MENUNGGU … #A-150`) dan navbar **Menu | Pesanan** muncul **267 ms** setelah pindah rute, tanpa reload (`window.__probe = 'tetap'`, tidak ada exception).
  - 8 menu termuat, tanpa overflow horizontal (`390 = 390`).
- Baris antrean uji sudah dibersihkan.

**Cara uji manual:**
1. Buka `/r/salted` di ponsel dengan `localStorage` bersih (belum punya antrean).
2. Isi nama dan nomor WhatsApp, tekan **Gabung Antrean**.
3. Setelah pindah ke `/r/salted/menu`, pastikan sticky status dan navbar **Menu | Pesanan** langsung tampil tanpa refresh.
4. Refresh halaman → dock tetap tampil (perilaku lama tetap jalan).

## 2026-12-17 — US-08 · Task 4: uji menambah item di ponsel (selesai)

**File:** `docs/CHANGELOG.md`, `docs/PROGRESS.md`

**Ringkasan:**
- Tidak ada perubahan kode produksi; seluruh alur US-08 diuji ulang di browser ponsel 390×844 dan layar kecil 360×640.
- Skenario mencakup menu seed, item Habis, lembar tambah (tutup/buka ulang mereset jumlah & catatan), stepper, catatan, badge navbar, `localStorage`, refresh, perpindahan ke Pesanan, sticky status, dan keterjangkauan tombol pada layar pendek.

**Bukti verifikasi (browser ponsel):**
- **390×844**:
  - 8 menu tampil, sticky status `MENUNGGU` dan navbar dua tab terlihat, tanpa overflow (`390 = 390`).
  - **Almond Croissant** tombol **Habis** `disabled`; klik tetap tidak membuka lembar.
  - Lembar **Butter Croissant** muat penuh di layar (tinggi 637 px), tombol total terlihat, jumlah awal `1`, total `Rp32.000`.
  - Tutup lewat X lalu buka lagi → jumlah kembali `1`, catatan kosong.
  - Stepper ke `3` + catatan `Tanpa gula` → tombol `Tambah ke keranjang · Rp96.000`; tambah → badge **3** dalam **1 ms**.
  - Tambah **Iced Americano** → badge **4** dalam **1 ms**; storage berisi 2 baris (3 Butter Croissant + catatan, 1 Iced Americano).
  - Scroll ke bawah → kartu terakhir berhenti di `y=628`, di atas dock (`y=679`), tidak tertutup.
  - Refresh `/r/salted/menu` → badge tetap **4**, sticky `MENUNGGU` tetap tampil, storage tetap 2 baris.
- **360×640**:
  - Lembar **Pain au Chocolat** dapat digulir (`scrollHeight 637 > clientHeight 576`); setelah digulir 61 px tombol `Tambah ke keranjang · Rp36.000` terlihat penuh.
  - Tanpa overflow horizontal (`360 = 360`).
- Data antrean uji sudah dibersihkan.

**Cara uji manual:**
1. Buka `/r/salted/menu` di ponsel (390×844) dengan antrean aktif.
2. Tekan **Tambah** pada Butter Croissant, coba tutup lalu buka lagi (jumlah & catatan harus reset).
3. Ubah jumlah ke 3, isi catatan, pastikan total `Rp96.000`, lalu tambah → badge navbar **3**.
4. Tambah Iced Americano → badge **4**; refresh → badge tetap **4** dan sticky status tetap ada.
5. Scroll ke item terakhir → tidak tertutup dock; coba layar 360×640 → lembar bisa digulir sampai tombol total.
6. Tekan tombol **Habis** pada Almond Croissant → tidak terjadi apa-apa.

## 2026-12-17 — US-08 · Task 3: keranjang tersimpan di browser + jumlah item di navbar (selesai)

**File:** `src/lib/cart.js`, `src/context/CartContext.jsx`, `src/components/customer/CustomerBottomNav.jsx`, `tests/cart.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `CART_STORAGE_KEY = 'antre:cart:salted'`; `saveCart` menyimpan JSON baris keranjang ke `localStorage` (menghapus kunci saat kosong) dan `readCart` membaca ulang dengan aman — data rusak/baris tidak valid dibuang, bukan membuat aplikasi error.
- `cartItemCount` menjumlahkan kuantitas semua baris untuk badge navbar.
- `CartProvider` membaca keranjang dari browser saat mount dan menyimpannya setiap isi berubah, sehingga keranjang bertahan setelah refresh.
- Navbar: tab **Pesanan** menampilkan badge jumlah item (mis. `3`) saat keranjang berisi; badge menyesuaikan warna tab aktif/nonaktif dan `aria-label` menyebut jumlah item. Angka di atas 99 ditampilkan `99+`.
- Tidak ada perubahan pada lembar tambah maupun halaman Menu dari Task 1–2.

**Bukti verifikasi:**
- Unit test `npm run test:unit`: **80 PASS / 0 FAIL**; `npm run lint` bersih; `npm run build` sukses.
- Uji browser ponsel 390×844:
  - Awal: tidak ada badge keranjang.
  - Tambah **2 × Kouign-Amann** (catatan `Bungkus terpisah`) → badge **2**; `localStorage['antre:cart:salted']` berisi 1 baris dengan `quantity: 2` dan catatan tersimpan.
  - Tambah **1 × Iced Americano** → badge **3** dalam **1 ms**; storage berisi 2 baris.
  - Refresh halaman `/r/salted/menu` → badge tetap **3** dan sticky status tetap tampil.
  - Pindah ke tab **Pesanan** → badge tetap **3**, `aria-label` tab `Pesanan, 3 item di keranjang`, tanpa overflow horizontal (`390 = 390`).
- Baris uji sudah dibersihkan.

**Cara uji manual:**
1. Di `/r/salted/menu`, tambah item lewat lembar tambah (mis. 2 × Kouign-Amann).
2. Pastikan badge angka **2** muncul di tab **Pesanan** navbar.
3. Tambah item lain, mis. 1 × Iced Americano → badge menjadi **3**.
4. Refresh halaman → badge tetap **3** (keranjang tersimpan di browser).
5. Pindah ke tab **Pesanan** lalu kembali ke **Menu** → badge tetap tampil.
6. Buka DevTools → Application → Local Storage → `antre:cart:salted` berisi JSON item, jumlah, dan catatan.

## 2026-12-17 — US-08 · Task 2: lembar tambah ke keranjang dengan stepper dan catatan (selesai)

**File:** `src/lib/cart.js` (baru), `tests/cart.test.mjs` (baru), `src/components/customer/AddToCartSheet.jsx` (baru), `src/context/CartContext.jsx` (baru), `src/context/cartContext.js` (baru), `src/hooks/useCart.js` (baru), `src/pages/customer/MenuPage.jsx`, `src/pages/customer/CustomerLayout.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- `cart.js`: batas jumlah 1–30 (`stepQuantity`), `createCartLine` (validasi item tersedia, jumlah bulat 1–30, catatan di-trim), dan `cartLineTotal`.
- `CartProvider` + `useCart`: keranjang sementara di memori untuk seluruh halaman pelanggan (disimpan ke browser di Task 3).
- `AddToCartSheet`: lembar bawah (dialog modal) berisi handle, tombol tutup, foto/placeholder berlabel `Foto <nama>`, nama, deskripsi, harga, stepper jumlah dengan tombol kurangi/tambah, catatan opsional maks 120 karakter, dan tombol **Tambah ke keranjang · Rp<total>** yang totalnya mengikuti jumlah.
- Lembar bisa ditutup lewat tombol X, tombol tutup/overlay, atau Escape; scroll halaman dikunci selama lembar terbuka.
- Item tersedia kini punya tombol **Tambah**; item Habis tetap tombol **Habis** nonaktif.
- Setelah ditambahkan, lembar tertutup dan muncul notifikasi singkat `N × <nama> ditambahkan ke keranjang`.

**Bukti verifikasi:**
- Unit test `npm run test:unit`: **75 PASS / 0 FAIL**; `npm run lint` bersih; `npm run build` sukses.
- Uji browser ponsel 390×844:
  - Item tersedia menampilkan tombol **Tambah** aktif; **Almond Croissant** tetap **Habis** `disabled`.
  - Ketuk **Tambah** Kouign-Amann → dialog muncul: judul, nama, deskripsi, harga `Rp45.000`, foto/placeholder, jumlah awal `1`, tombol `Tambah ke keranjang · Rp45.000`, `body overflow: hidden`.
  - Tambah jumlah dua kali → `3` dan total `Rp135.000`; kurangi sekali → `2` dan total `Rp90.000`.
  - Isi catatan `Bungkus terpisah` → tersimpan di field.
  - Tekan tombol tambah → dialog tertutup dalam **7 ms**, notifikasi `2 × Kouign-Amann ditambahkan ke keranjang`, scroll halaman pulih.
  - Sticky status dan navbar tetap ada; tanpa overflow horizontal (`390 = 390`).
- Baris uji sudah dibersihkan.

**Cara uji manual:**
1. Buka `/r/salted/menu` di ponsel, tekan **Tambah** pada item tersedia.
2. Pastikan lembar menampilkan foto/placeholder, nama, deskripsi, harga, stepper jumlah, catatan opsional, dan tombol dengan total.
3. Ubah jumlah dengan tombol − / + → total di tombol ikut berubah (batas 1–30).
4. Isi catatan opsional lalu tekan **Tambah ke keranjang** → lembar tertutup dan notifikasi muncul.
5. Coba item **Almond Croissant** → tombol **Habis** tidak bisa ditekan.

## 2026-12-17 — US-08 · Task 1: halaman Menu dari data seed + penanda Habis (selesai)

**File:** `src/lib/menu.js` (baru), `tests/menu.test.mjs` (baru), `src/pages/customer/MenuPage.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- `src/lib/menu.js`: `normalizeMenuItem`, `fetchMenuItems` (query `menu_items` join `restaurants!inner(slug)` untuk `salted`, urut `sort_order`), `groupMenuItems` (urutan kategori Pastry → Dessert → Minuman), `formatRupiah` (`Rp45.000`), dan `canAddMenuItem`.
- `MenuPage` kini memuat menu dari database (bukan placeholder) dengan keadaan loading, error + **Coba lagi**, dan menu kosong.
- Kartu menu menampilkan thumbnail (foto `image_url` bila ada; fallback inisial berwarna per kategori), nama, deskripsi, harga, serta badge **Habis** untuk item `is_available = false`.
- Item Habis tampil redup dan memiliki tombol **Habis** nonaktif (`aria-label="<nama> habis, tidak dapat ditambahkan"`), sehingga tidak bisa ditambahkan.
- Navbar dua tab **Menu** / **Pesanan** dan sticky status tetap tampil dari layout pelanggan; halaman Pesanan masih placeholder.

**Bukti verifikasi:**
- Unit test `npm run test:unit`: **71 PASS / 0 FAIL**; `npm run lint` bersih; `npm run build` sukses.
- Uji browser ponsel 390×844 dengan antrean aktif: **8** menu tampil dari seed, urut kategori **PASTRY → DESSERT → MINUMAN**, harga terformat (`Rp45.000`, `Rp28.000`, dst.).
- **Almond Croissant** (`data-available="false"`) menampilkan badge **Habis** dan tombol **Habis** `disabled`; 7 item lain `data-available="true"` tanpa tombol Habis.
- Navbar dua tab tampil, tab **Menu** aktif; sticky status (`KONFIRMASI`) tampil di atas navbar.
- Tidak ada overflow horizontal (`scrollWidth = clientWidth = 390`).
- Baris uji sudah dibersihkan.

**Cara uji manual:**
1. Daftar antrean di `/r/salted`, lalu masuk ke `/r/salted/menu` di ponsel.
2. Pastikan 8 menu dari seed tampil terkelompok Pastry, Dessert, Minuman dengan harga rupiah.
3. Cari **Almond Croissant** → tampil penanda **Habis** dan tombolnya nonaktif.
4. Pastikan navbar **Menu | Pesanan** dan sticky status tetap terlihat; tab **Menu** aktif.
5. Refresh halaman → menu tetap dimuat dari database.

## 2026-12-17 — US-15 · Task 2: aksi server seat_customer, timer berhenti, pindah ke Sedang Makan (selesai)

**File:** `scripts/test-status-transitions.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Aksi server `seat_customer` (sudah ada di migrasi skema) diverifikasi dan dikunci lewat uji transisi tambahan:
  - `seat_customer` ditolak dari `MENUNGGU`, `TERKONFIRMASI`, dan saat diulang dari `SEDANG_MAKAN` (`Bisa duduk hanya dari status DIPANGGIL, bukan ...`).
  - Pelanggan biasa (bukan staf) ditolak (`Anda bukan staf restoran ini`).
  - `DIPANGGIL → SEDANG_MAKAN` sukses: `seated_at` tercatat dan tidak lebih awal dari `called_at`.
  - `get_queue_info` milik pelanggan mengembalikan `SEDANG_MAKAN` — sumber data sticky pelanggan.
- Tidak ada perubahan kode produksi: tombol dan pemanggilan RPC sudah terpasang di Task 1, perpindahan baris dan hilangnya timer mengikuti data status.

**Bukti verifikasi:**
- `npm run test:transitions`: **PASS 29 | FAIL 0 | SKIP 0**.
- Uji browser dua perangkat (staf 1024×768 + pelanggan 390×844):
  - Sebelum: baris staf `Dipanggil Datang 14:55` dengan **1** timer; sticky pelanggan `MEJA SIAP Datang dalam 14:56` dengan **1** timer.
  - Klik **Sudah duduk** → baris pindah ke tabel **Sedang Makan** dalam **869 ms**, timer di tabel **0**, tanpa reload.
  - Sticky pelanggan berubah menjadi **`SEDANG MAKAN Urutan terdepan · 0:00`** dalam **870 ms**, `timers=0`, teks `Datang dalam` hilang; setelah 2,2 detik tetap tanpa timer. `window.__probe='tetap'` di kedua perangkat.
  - DB: `status=SEDANG_MAKAN`, `seated_at` terisi setelah `called_at`.
- `npm run lint` bersih; `npm run test:unit` **65 PASS / 0 FAIL**; `npm run build` sukses.
- Baris uji sudah dibersihkan.

**Cara uji manual:**
1. Jalankan `npm run test:transitions` → semua PASS.
2. Buka `/staff` di tablet dan `/r/salted/menu` di ponsel untuk tamu yang sama berstatus **Dipanggil**.
3. Tekan **Sudah duduk** di tablet → baris pindah ke tabel **Sedang Makan** tanpa refresh; hitung mundur di baris hilang.
4. Pastikan sticky ponsel berubah **Sedang Makan** dan tidak lagi menampilkan hitung mundur kedatangan.
5. Cek DB: `status=SEDANG_MAKAN`, `seated_at` terisi.

## 2026-12-17 — US-15 · Task 1: tombol Sudah duduk untuk pelanggan DIPANGGIL (selesai)

**File:** `src/lib/staffDashboard.js`, `src/components/staff/StaffQueueTables.jsx`, `src/pages/staff/StaffQueuePage.jsx`, `tests/staffDashboard.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `canSeatCustomer(status)` hanya `true` untuk `DIPANGGIL`; konstanta `SEAT_DISABLED_REASON = 'Hanya untuk tamu yang sudah dipanggil'`.
- `seatCustomer(client, entryId)` memanggil RPC `seat_customer` dan mengembalikan baris hasil normalisasi.
- Tombol **Sudah duduk** (warna status Sedang Makan `#26A69A`) muncul di kolom Aksi hanya untuk baris `DIPANGGIL`; tombol Panggil tetap nonaktif dengan keterangannya.
- Handler `handleSeat` di halaman staf: label pending **Menyimpan…**, menahan aksi lain selama proses, error server tampil di banner, lalu data dimuat ulang (real-time + reloadKey) sehingga baris pindah ke tabel **Sedang Makan** tanpa refresh.
- Padding horizontal tabel Antrean dirapatkan dan lebar maksimum kolom Nama disesuaikan (130 px) agar dua tombol di kolom Aksi tetap muat di 1280 px tanpa scroll horizontal.

**Bukti verifikasi:**
- Unit test `npm run test:unit`: **65 PASS / 0 FAIL**; `npm run lint` bersih; `npm run build` sukses.
- Uji browser 1024×768 dengan baris `DIPANGGIL` + baris `TERKONFIRMASI` bernama panjang:
  - Baris `DIPANGGIL` menampilkan tombol **Panggil** nonaktif (`title="Menunggu konfirmasi kedatangan"`) dan **Sudah duduk** aktif (`title="Tandai tamu sudah duduk"`); baris `TERKONFIRMASI` hanya punya **Panggil** aktif.
  - Klik **Sudah duduk** → baris pindah dari tabel Antrean ke tabel **Sedang Makan** dalam **867 ms** tanpa reload (`window.__probe='tetap'`), hitung mundur hilang (`timers=0`), ringkasan staf ikut berubah (antrean 1, sedang makan 1).
  - DB: status `SEDANG_MAKAN`, `seated_at` terisi.
  - Tabel tanpa overflow horizontal di 1024 px (762=762) dan 1280 px (686=686), termasuk saat baris `DIPANGGIL` masih tampil.
- Baris uji sudah dibersihkan.

**Cara uji manual:**
1. Pastikan ada tamu berstatus **Dipanggil** di `/staff` (lakukan Panggil dari status Terkonfirmasi).
2. Cek baris tersebut menampilkan tombol **Panggil** nonaktif dan **Sudah duduk** aktif; baris status lain tidak menampilkan **Sudah duduk**.
3. Tekan **Sudah duduk** → tombol berubah **Menyimpan…**, lalu baris pindah ke tabel **Sedang Makan** tanpa refresh; badge hitung mundur hilang.
4. Cek DB `queue_entries`: `status = SEDANG_MAKAN`, `seated_at` terisi.

## 2026-12-17 — US-14 · Task 3: badge Dipanggil + hitung mundur di baris, uji alur dua perangkat (selesai)

**File:** `src/lib/staffDashboard.js`, `src/components/staff/StaffQueueTables.jsx`, `tests/staffDashboard.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `normalizeStaffEntry` kini membawa `calledAt` dan `arriveDeadlineAt`; query dashboard memilih kolom `called_at` dan `arrive_deadline_at`.
- Helper `shouldShowArriveCountdown(entry)` hanya `true` untuk status `DIPANGGIL` dengan tenggat kedatangan.
- Sel Status di tabel Antrean menampilkan badge **Dipanggil** (hijau) + teks kecil `Datang mm:ss` memakai komponen `Countdown` reusable; hitung mundur berjalan tiap detik tanpa reload.
- Ditambahkan unit test: pemetaan waktu panggil/tenggat, kolom query dashboard, dan aturan tampil hitung mundur.

**Bukti verifikasi:**
- Unit test `npm run test:unit`: **62 PASS / 0 FAIL**; `npm run lint` bersih; `npm run build` sukses.
- Uji browser dua perangkat (staf tablet 1024×768 + pelanggan ponsel 390×844):
  - Sebelum panggil: baris `Terkonfirmasi`, **0** elemen timer.
  - Klik **Panggil** → baris berubah `Dipanggil` + `Datang 15:00` dalam **683 ms**, badge `data-status="DIPANGGIL"`, timer punya `aria-label="Sisa waktu 15:00"`.
  - Hitung mundur berjalan: `15:00` → `14:58` setelah ±2,2 detik.
  - Sticky pelanggan berubah menjadi **`MEJA SIAP` + `Datang dalam 15:00`** dalam **869 ms** tanpa reload (`window.__probe='tetap'` di kedua perangkat).
  - Tidak ada overflow horizontal tabel pada 1024 px (scrollW=clientW=762) maupun 1280 px (scrollW=clientW=686).
  - DB: `called_at` dan `arrive_deadline_at` tepat **15 menit**.
- Baris uji sudah dibersihkan.

**Cara uji manual:**
1. Buka `/staff` di tablet dan `/r/salted/menu` di ponsel untuk tamu yang sama berstatus Terkonfirmasi.
2. Tekan **Panggil** di tablet → baris menampilkan badge **Dipanggil** dan hitung mundur `Datang mm:ss` yang terus berkurang.
3. Pastikan sticky ponsel berubah **Meja siap** + `Datang dalam mm:ss` tanpa refresh.
4. Cek tabel tetap muat tanpa scroll horizontal di 1024 px dan 1280 px.

## 2026-12-17 — US-14 · Task 2: aksi server call_customer, tenggat 15 menit, sinkron sticky pelanggan (selesai)

**File:** `scripts/test-status-transitions.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Aksi server `call_customer` (sudah ada di migrasi skema) diverifikasi ulang dan dikunci dengan uji transisi tambahan:
  - `MENUNGGU`, `KONFIRMASI`, dan `DIPANGGIL` → `call_customer` ditolak server (`Bisa dipanggil hanya dari status TERKONFIRMASI, bukan ...`).
  - Pelanggan biasa (bukan staf) ditolak saat memanggil `call_customer` (`Anda bukan staf restoran ini`).
  - `TERKONFIRMASI → DIPANGGIL` sukses: `called_at` terisi, `arrive_deadline_at` = `called_at` + `arrive_minutes` dari `app_config` (15 menit).
  - `get_queue_info` milik pelanggan mengembalikan status `DIPANGGIL` dan `arrive_deadline_at` yang sama — sumber data sticky pelanggan.
- Sticky pelanggan sudah tersinkron real-time lewat `subscribeToQueueEntry` + `useQueueStatus`; tidak perlu perubahan kode produksi.
- Catatan: kegagalan uji Task 2 sebelumnya berasal dari assertion uji browser yang mencari teks `Meja siap` case-sensitive, padahal CSS `uppercase` membuat `innerText` menjadi `MEJA SIAP`; assertion diperbaiki.

**Bukti verifikasi:**
- `npm run test:transitions`: **PASS 24 | FAIL 0 | SKIP 0**.
- Uji browser dua perangkat (staf 1024×768 + pelanggan 390×844):
  - Sebelum panggil: sticky `TERKONFIRMASI Urutan terdepan · 0:00 #A-124`.
  - Klik **Panggil** di dashboard staf → sticky pelanggan berubah menjadi **`MEJA SIAP` + `Datang dalam 15:00`** dalam **370 ms**, countdown `[role="timer"]` tampil, tanpa reload (`window.__probe = 'tetap'` di kedua perangkat).
  - Baris staf berubah menjadi **Dipanggil** dalam **556 ms** tanpa reload.
  - DB: `called_at` terisi dan `arrive_deadline_at` tepat **15 menit** setelahnya.
- `npm run lint` bersih; `npm run test:unit` **60 PASS / 0 FAIL**; `npm run build` sukses.
- Baris uji sudah dibersihkan.

**Cara uji manual:**
1. Jalankan `npm run test:transitions` → semua PASS.
2. Buka `/staff` di tablet dan `/r/salted/menu` di ponsel dengan antrean yang sama (status Terkonfirmasi).
3. Tekan **Panggil** di tablet → sticky pelanggan berubah **Meja siap** + hitung mundur 15 menit tanpa refresh; baris staf menjadi **Dipanggil**.
4. Cek DB `queue_entries`: `arrive_deadline_at - called_at` = 15 menit.
5. Coba `call_customer` dari status lain lewat SQL/RPC → ditolak server.

## 2026-12-17 — US-14 · Task 1: tombol Panggil hanya untuk status TERKONFIRMASI (selesai)

**File:** `src/lib/staffDashboard.js`, `src/pages/staff/StaffQueuePage.jsx`, `src/components/staff/StaffQueueTables.jsx`, `tests/staffDashboard.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Tombol **Panggil** ditambahkan di kolom Aksi tabel Antrean.
- Tombol hanya aktif saat status `TERKONFIRMASI`; status lain nonaktif dengan keterangan `Menunggu konfirmasi kedatangan` pada `title` dan `aria-label`.
- `canCallCustomer(status)` menjadi satu-satunya aturan tampilan tombol; `callCustomer(client, entryId)` memanggil RPC server `call_customer`.
- Saat menekan Panggil: tombol berubah menjadi **Memanggil…**, semua tombol Panggil lain ditahan sementara, lalu dashboard dimuat ulang lewat real-time.
- Error dari server ditampilkan di banner halaman yang sudah ada.
- Padding horizontal tabel dirapatkan agar tombol baru tetap muat penuh di lebar tablet 1280 px tanpa scroll horizontal.

**Bukti verifikasi:**
- Uji unit: `canCallCustomer` hanya `true` untuk `TERKONFIRMASI`; `callCustomer` mengirim `p_queue_entry_id` dan meneruskan error server.
- Uji browser 1280×800 dengan empat status: tombol Menunggu/Konfirmasi/Dipanggil nonaktif + title benar; hanya Terkonfirmasi aktif.
- Klik Panggil pada baris Terkonfirmasi → status berubah menjadi **Dipanggil** di tablet dalam **822 ms** tanpa reload; DB mencatat `arrive_deadline_at` tepat **15 menit** setelah `called_at`.
- RPC `call_customer` langsung pada status `MENUNGGU` ditolak server: `Bisa dipanggil hanya dari status TERKONFIRMASI, bukan MENUNGGU`.
- `npm run lint` bersih; `npm run test:unit` **60 PASS / 0 FAIL**; `npm run build` sukses.
- Baris uji sudah dihapus.

**Cara uji manual:**
1. Login staf, buka `/staff` di tablet.
2. Pastikan tamu berstatus Menunggu/Konfirmasi/Dipanggil memiliki tombol Panggil nonaktif; arahkan kursor untuk melihat keterangan **Menunggu konfirmasi kedatangan**.
3. Pastikan hanya tamu berstatus Terkonfirmasi yang tombol Panggil-nya aktif.
4. Tekan Panggil → tombol berubah **Memanggil…**, lalu badge status menjadi **Dipanggil** tanpa refresh.
5. Coba panggil lewat RPC/SQL pada status lain → server harus menolak.

## 2026-12-16 — US-13 · Task 5: uji real-time & keterbacaan tablet (selesai)

**File:** `src/pages/staff/StaffDashboardLayout.jsx`, `src/components/staff/StaffSidebar.jsx`, `src/components/staff/StaffDetailPanel.jsx`, `src/components/staff/StaffSummaryChips.jsx`, `src/components/staff/StaffQueueTables.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- Penyesuaian keterbacaan tablet: panel kanan "Detail Pelanggan" baru tampil pada layar ≥1280 px (`xl:block`), sidebar 220 px, jarak/tepi halaman dirapatkan, chip ringkasan tidak memotong teks, padding tabel & ukuran header disesuaikan.
- Hasilnya pada tablet 1024×768 (iPad lanskap) kedua tabel tampil penuh tanpa scroll horizontal; pada 1280×800 panel detail tampil dan tabel tetap muat.
- Uji real-time browser dua jendela: Chrome ponsel 390×844 di `/r/salted` dan Chrome tablet 1024×768 di `/staff`; penanda `window.__probe` memastikan halaman tablet tidak pernah reload.
- Tidak ada perubahan logika aplikasi; semua status diuji lewat alur transisi server yang sah (pelanggan daftar/konfirmasi, staf panggil/dudukkan/selesaikan).

**Bukti verifikasi:**
- Daftar dari ponsel → baris muncul di tablet **653 ms** (badge Menunggu).
- KONFIRMASI → tablet **410 ms**; pelanggan `confirm_arrival` (TERKONFIRMASI) → **656 ms**; `call_customer` (Dipanggil) → **249 ms**; `seat_customer` (Sedang Makan) pindah ke tabel Sedang Makan **491 ms**; `finish_customer` (Selesai) hilang dari kedua tabel **245 ms**.
- `window.__probe` tetap `'tetap'` di semua tahap (tanpa refresh).
- Screenshot tablet 1024×768, 1180×820, 1280×800 diperiksa: chip terbaca, lima warna badge jelas, kolom No/Nama/Jumlah/Jam daftar/Status/Pesanan/Aksi tampil utuh.
- `npm run lint` bersih; `npm run test:unit` 57 PASS / 0 FAIL; `npm run build` sukses.
- Baris uji dihapus setelah pengujian; data demo tidak meninggalkan antrean aktif uji.

**Cara uji manual:**
1. Login staf di tablet lanskap, buka `/staff`; pastikan kedua tabel tampil penuh tanpa scroll horizontal di lebar 1024 px.
2. Di ponsel, buka `/r/salted`, isi nama/jumlah/WhatsApp, lalu tekan **Gabung Antrean**.
3. Tanpa menyentuh tablet, pastikan baris baru muncul di tabel Antrean dalam ±1 detik dengan badge warna sesuai status.
4. Perbarui status lewat SQL/aksi staf (KONFIRMASI → TERKONFIRMASI → Dipanggil → Sedang Makan → Selesai); pastikan baris/badge berpindah real-time tanpa refresh.
5. Ukur keterbacaan: teks chip dan tabel terbaca jelas, semua kolom utama terlihat penuh, warna lima status berbeda.

## 2026-12-16 — US-13 · Task 4: komponen Badge status berwarna (selesai)

**File:** `src/components/Badge.jsx` (baru), `src/lib/queueStatus.js`, `src/components/staff/StaffQueueTables.jsx`, `tests/queueStatus.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Komponen `Badge` reusable: pil status dengan titik warna, latar tint, dan border lembut; warna diambil dari metadata status (palet AGENTS.md), label staf dari `getStaffQueueStatusMeta`.
- Warna & label lima status dashboard:
  - Menunggu `#78909C`
  - Konfirmasi `#F5A623`
  - Terkonfirmasi `#4A90D9`
  - Dipanggil `#43A047` (label staf "Dipanggil", pelanggan tetap "Meja siap")
  - Sedang Makan `#26A69A`
- `StaffQueueTables`: pill status inline diganti `<Badge status={entry.status} />`; header tabel Sedang Makan memakai `<Badge status="SEDANG_MAKAN" />` + chip jumlah tamu.
- Metadata `QUEUE_STATUS_META` ditambah `staffLabel`; `getQueueStatusMeta` mengembalikan bentuk lama `{ label, color }` (tidak mengubah layar pelanggan).

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 57 PASS / 0 FAIL (uji baru: lima status staf, label & warna unik).
- `npm run build` — sukses.

**Cara uji:**
1. Login staf, buka `/staff` di tablet lanskap.
2. Daftar antrean baru dari pelanggan → baris muncul dengan badge **Menunggu** abu-biru.
3. Ubah status di SQL Editor ke `KONFIRMASI` → badge berubah oranye **Konfirmasi** tanpa refresh.
4. Ubah ke `TERKONFIRMASI` → badge biru **Terkonfirmasi**.
5. Sebagai staf, panggil pelanggan (`call_customer`) → badge hijau **Dipanggil**.
6. Dudukkan (`seat_customer`) → baris pindah ke tabel Sedang Makan; header menampilkan badge teal **Sedang Makan** dan jumlah tamu bertambah.
7. Pastikan kelima warna berbeda jelas dan teks tetap terbaca di tablet.

## 2026-12-16 — US-13 · Task 3: tabel antrean & Sedang Makan real-time (selesai)

**File:** `src/lib/staffDashboard.js`, `src/lib/format.js`, `src/components/staff/StaffQueueTables.jsx` (baru), `src/components/staff/StaffSummaryChips.jsx`, `src/pages/staff/StaffQueuePage.jsx`, `tests/staffDashboard.test.mjs`, `tests/format.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- `fetchStaffDashboard(client)` mengambil ringkasan (`get_queue_summary`) + baris `queue_entries` hari ini WIB untuk status antrean aktif dan `SEDANG_MAKAN`, lalu memisahkannya menjadi `queueEntries` dan `diningEntries` (urut `queue_number`).
- `StaffQueueTables` menampilkan dua tabel dalam satu halaman:
  - **Antrean** — kolom No (`A-xxx`), Nama, Jumlah, Jam daftar (WIB), Status (pill sementara), Pesanan (`—` placeholder), Aksi (`—` placeholder).
  - **Sedang Makan** — kolom No, Nama, Jumlah, Pesanan (`—` placeholder), Aksi (`—` placeholder).
  - Masing-masing punya badge jumlah, state loading skeleton, dan pesan kosong.
- `subscribeToStaffQueue(client, onChange)` berlangganan `postgres_changes` (`event: '*'`, tabel `queue_entries`) dengan nama channel unik; setiap event memicu muat ulang dashboard (ringkasan + kedua tabel) tanpa refresh.
- `StaffQueuePage`: satu error banner global + **Coba lagi**; muat ulang real-time tetap mempertahankan tabel yang sudah tampil bila terjadi error sementara.
- `formatQueueDisplay(queueNumber)` → `A-101`, `A-102`, dst.
- Error chip dipindah ke banner halaman; chip menampilkan `—` saat gagal.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 56 PASS / 0 FAIL (uji baru: normalisasi baris, pemisahan tabel, query dashboard, langganan realtime, format nomor).
- `npm run build` — sukses.
- Uji langsung Supabase: staf login + `subscribeToStaffQueue`; pelanggan daftar → event realtime #1, `fetchStaffDashboard` menemukan `A-103 Uji Tabel US-13 MENUNGGU`; pelanggan batal → event #2, baris hilang dari antrean. Baris uji sudah dibatalkan.

**Cara uji:**
1. Login staf, buka `/staff` di tablet lanskap lebar (mis. 1280×800).
2. Pastikan tabel **Antrean** memiliki kolom No, Nama, Jumlah, Jam daftar, Status, Pesanan, Aksi; di bawahnya tabel **Sedang Makan**.
3. Dari ponsel/tab pelanggan, daftar antrean baru → baris baru muncul di tabel Antrean tanpa refresh; chip Jumlah Antrean ikut berubah.
4. Batalkan antrean dari pelanggan (atau ubah status di SQL) → baris hilang/berpindah tanpa refresh.
5. Saat data kosong tampil pesan "Belum ada antrean aktif hari ini." / "Belum ada tamu yang sedang makan."
6. Perkecil lebar jendela → tabel bisa digeser horizontal tanpa merusak layout.

## 2026-12-16 — US-13 · Task 2: chip ringkasan dashboard staf (selesai)

**File:** `src/lib/staffDashboard.js` (baru), `src/components/staff/StaffSummaryChips.jsx` (baru), `tests/staffDashboard.test.mjs` (baru), `src/pages/staff/StaffQueuePage.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- Tiga chip ringkasan berbentuk kartu putih di atas dashboard (grid 3 kolom di tablet):
  - **Jumlah Antrean** — `total_active` dari `get_queue_summary()` (MENUNGGU/KONFIRMASI/TERKONFIRMASI/DIPANGGIL hari ini), ikon daftar, aksen navy.
  - **Estimasi Tunggu** — `estimate_minutes` dari RPC yang sama, satuan "menit", ikon jam, aksen amber `#F5A623`.
  - **Sedang Makan** — hitungan baris `queue_entries` status `SEDANG_MAKAN` hari ini (tanggal WIB `getJakartaDateString`), ikon cangkir, aksen teal `#26A69A`.
- `fetchStaffOverview(client)` menjalankan `get_queue_summary`, lalu query `count` `queue_entries` dengan filter `restaurant_id`, `queue_date` hari ini WIB, `status = SEDANG_MAKAN` (dilindungi RLS staf).
- `StaffSummaryChips`: skeleton saat memuat, angka `tabular-nums`, pesan error + tombol **Coba lagi** (memuat ulang).
- `StaffQueuePage`: judul "Antrean", subjudul, chip ringkasan; placeholder tabel dipertahankan untuk Task 3.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 51 PASS / 0 FAIL (4 uji baru: tanggal WIB, normalisasi, query, error).
- `npm run build` — sukses.
- Uji langsung Supabase (staf login): sebelum daftar `{totalActive:0, estimateMinutes:0, diningCount:0}`; setelah pelanggan uji daftar `{totalActive:1, estimateMinutes:45, diningCount:0}`; setelah `cancel_queue` kembali `0/0/0`.

**Cara uji:**
1. Login staf di `/staff/login`, buka `/staff` pada jendela tablet lanskap.
2. Tiga chip tampil: Jumlah Antrean, Estimasi Tunggu (menit), Sedang Makan.
3. Daftar antrean baru dari ponsel (atau tab lain) → kembali ke `/staff` / tekan Coba lagi setelah error; angka Jumlah Antrean naik dan estimasi menyesuaikan.
4. Bila query gagal (mis. jaringan putus), muncul kotak error merah + **Coba lagi**.
5. Catatan: pembaruan chip tanpa refresh menyusul bersama tabel real-time di Task 3.

## 2026-12-16 — US-13 · Task 1: layout tablet lanskap dashboard staf (selesai)

**File:** `src/pages/staff/StaffDashboardLayout.jsx` (baru), `src/pages/staff/StaffQueuePage.jsx` (baru), `src/pages/staff/StaffHistoryPage.jsx` (baru), `src/components/staff/StaffSidebar.jsx` (baru), `src/components/staff/StaffTopbar.jsx` (baru), `src/components/staff/StaffDetailPanel.jsx` (baru), `src/lib/format.js`, `tests/format.test.mjs` (baru), `src/App.jsx`, `src/pages/staff/StaffPage.jsx` (dihapus), `docs/PROGRESS.md`

**Ringkasan:**
- Layout dashboard staf sesuai desain R1: sidebar kiri putih (brand "Salted" + badge "BLOKM" + "Floor Staff System", menu **Antrean** `/staff` dan **Riwayat** `/staff/riwayat` dengan ikon, blok "Waitstaff Floor 1 · Aktif" + tombol **Keluar**).
- Topbar putih: ikon dapur + "Salted", chip jam **HH:MM WIB** (diperbarui tiap 30 detik dari `formatWibTime` UTC+7), avatar bulat navy.
- Area utama `bg-brand-bg` berisi `Outlet` (sementara halaman Antrean & Riwayat placeholder).
- Panel kanan placeholder "Detail Pelanggan" ("Pilih pelanggan untuk melihat detail dan pesanan.") — tampil di layar `lg` ke atas, siap diisi di US-10.
- Rute `/staff` dibungkus `RequireStaffAuth` → `StaffDashboardLayout` → index `StaffQueuePage`, `riwayat` `StaffHistoryPage`.
- Tombol keluar dipindah dari halaman placeholder lama ke sidebar.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 47 PASS / 0 FAIL (2 uji baru `formatWibTime`).
- `npm run build` — sukses.

**Cara uji:**
1. Login di `/staff/login` → masuk `/staff` di jendela tablet lanskap (mis. 1280×800 / 1440×900).
2. Sidebar kiri memuat brand + menu Antrean/Riwayat; menu aktif berlatar abu lembut.
3. Topbar menampilkan "Salted", jam WIB berjalan, dan avatar.
4. Panel kanan tampil dengan ikon + "Detail Pelanggan" + teks placeholder.
5. Klik **Riwayat** → URL `/staff/riwayat`, menu Riwayat aktif, halaman placeholder; kembali ke Antrean.
6. Klik **Keluar** di sidebar → kembali ke `/staff/login`; buka `/staff` → diarahkan ke login.
7. Refresh `/staff` → sesi tetap, layout tampil.

## 2026-12-16 — US-12 · Task 2: proteksi rute staf & tombol keluar (selesai)

**File:** `src/components/staff/RequireStaffAuth.jsx` (baru), `src/pages/staff/StaffPage.jsx`, `src/lib/staffAuth.js`, `tests/staffAuth.test.mjs`, `src/App.jsx`, `README.md`, `docs/PROGRESS.md`

**Ringkasan:**
- `RequireStaffAuth` membungkus rute `/staff` dan turunannya (`<Route path="/staff" element={<RequireStaffAuth />}>` + `<Outlet />`): saat memeriksa sesi tampil "Memeriksa sesi staf…"; bila tidak ada sesi staf → `Navigate` ke `/staff/login` (`replace`); bila ada → tampilkan halaman.
- Memantau `auth.onAuthStateChange` agar keluar dari tab lain / sesi berakhir langsung mengarahkan ke login; subscription dibersihkan saat unmount.
- `getStaffSession` + `isStaffAuthSession`: sesi harus punya email dan bukan sesi anonim pelanggan — sesi anonim dari fitur daftar antrean tidak bisa dipakai membuka `/staff`.
- `signOutStaff` memanggil `auth.signOut` (error diteruskan).
- `StaffPage`: tombol **Keluar** di kanan atas (loading "Keluar…"), keluar sukses → `navigate('/staff/login', { replace: true })`; error tampil di kotak merah. Tampilan disamakan dengan tema pelanggan (navy/bg), teks placeholder diperbarui.
- README: rute `/staff` ditandai terproteksi.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 45 PASS / 0 FAIL (3 uji baru: sesi staf/anonim, `signOutStaff`).
- `npm run build` — sukses.
- Uji langsung Supabase (tanpa mencetak rahasia): sebelum login `getStaffSession` → **null**; setelah login → **sesi staf OK**; setelah keluar → **null**; sesi anonim pelanggan → **ditolak**.

**Cara uji:**
1. Pastikan belum login (atau klik Keluar). Buka `/staff` langsung → diarahkan ke `/staff/login`.
2. Login dengan akun demo (`staf@salted.test`) → masuk `/staff`, tombol **Keluar** terlihat di kanan atas.
3. Refresh `/staff` → tetap masuk (sesi tersimpan browser).
4. Klik **Keluar** → kembali ke `/staff/login`; buka `/staff` lagi → diarahkan ke login.
5. Buka `/staff/apa-saja` saat belum login → diarahkan ke login (semua turunan `/staff` ikut terlindungi).
6. Uji silang: daftar antrean pelanggan di browser yang sama (sesi anonim), lalu buka `/staff` → tetap diminta login staf.

## 2026-12-16 — US-12 · Task 1: halaman login staf (selesai)

**File:** `src/pages/staff/StaffLoginPage.jsx` (baru), `src/lib/staffAuth.js` (baru), `tests/staffAuth.test.mjs` (baru), `src/App.jsx`, `README.md`, `docs/PROGRESS.md`

**Ringkasan:**
- Halaman `/staff/login` bertema sama dengan layar pelanggan (navy `#1b2559`, latar `#f5f7fb`, kartu putih rounded): logo Salted, badge "Staf", field Email + Kata Sandi berikon, tombol utama "Masuk", info akun demo (`staf@salted.test`).
- `signInStaff(client, { email, password })` memakai `client.auth.signInWithPassword`; email di-trim; validasi field kosong; error `invalid_credentials` dipetakan ke pesan **"Email atau kata sandi salah."**; error lain diteruskan; sesi kosong ditolak.
- Submit menampilkan spinner "Memeriksa…", mengunci field/tombol, lalu `navigate('/staff', { replace: true })` saat berhasil.
- Pesan error tampil di kotak merah dengan `role="alert"`.
- README: bagian **Akun staf demo (US-12)** — email demo `staf@salted.test`, kata sandi tidak di-commit (diatur di Supabase / `.env.test` lokal), syarat baris `staff_members`; tabel rute menambah `/staff/login`.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 42 PASS / 0 FAIL (4 uji baru `signInStaff`).
- `npm run build` — sukses.
- Uji langsung Supabase (memakai kredensial `.env.test`, tanpa mencetak rahasia): login akun demo **OK** (`session: true`), baris `staff_members` **Staf Demo/staff**, `signOut` **OK**, kata sandi salah → **"Email atau kata sandi salah."**.

**Cara uji:**
1. Jalankan `npm run dev`, buka `/staff/login` di tablet/ponsel.
2. Tampilan senada dengan layar pelanggan; info "Akun demo: staf@salted.test" tampil di bawah form.
3. Kosongkan field lalu klik **Masuk** → "Email wajib diisi." / "Kata sandi wajib diisi."
4. Masukkan email demo + kata sandi salah → **"Email atau kata sandi salah."**
5. Masukkan email demo + kata sandi benar (dari Supabase/.env.test) → tombol berubah "Memeriksa…" lalu pindah ke `/staff`.
6. Catatan: proteksi rute `/staff` dan tombol keluar menyusul Task 2.

## 2026-12-16 — US-02 · Task 5 (revisi): halaman Status Antrean sesuai desain C2 (selesai)

**File:** `src/pages/customer/QueueStatusPage.jsx` (baru), `src/hooks/useQueueStatus.js` (baru), `src/components/customer/QueueStatusCard.jsx`, `src/pages/customer/CustomerLayout.jsx`, `src/App.jsx`, `src/lib/queue.js`, `tests/queue.test.mjs`, `src/components/customer/QueueDetailSheet.jsx` (dihapus), `docs/PROGRESS.md`

**Ringkasan:**
- Mengganti bottom sheet menjadi **halaman terpisah `/r/salted/status`** mengikuti desain C2:
  - Header: tombol kembali ke `/r/salted/menu` + ikon pengguna.
  - Kartu nomor: label "NOMOR ANTREAN KAMU", nomor besar `A-xxx`, status berwarna (dot + label), garis pemisah, `Nama · N orang` (dari `fetchQueueGuest` → `select name, party_size`).
  - Kartu estimasi: ikon jam, "Estimasi Waktu Tunggu", "Estimasi: N menit", "X di depan", kotak info abu berisi pesan atau hitung mundur `Countdown` untuk `KONFIRMASI`/`DIPANGGIL`.
  - Kartu CTA navy: "Sambil menunggu, intip menu yuk!" → `/r/salted/menu`.
  - Tombol "Batalkan Antrean" merah lembut nonaktif (placeholder US-06).
  - Keadaan khusus: belum ada antrean, antrean berakhir, loading skeleton, error + coba lagi.
- Logika muat + realtime + status akhir diekstrak ke hook `useQueueStatus(entryId, onEnded)`; dipakai `QueueStatusCard` dan `QueueStatusPage`.
- `QueueStatusCard`: ketuk kartu → `navigate('/r/salted/status')`; bottom sheet dihapus.
- `CustomerLayout`: dock (kartu + navbar) disembunyikan di halaman status agar tidak menumpuk dengan konten C2.
- `subscribeToQueueEntry`: topik channel diberi nomor urut agar dua komponen yang berlangganan bersamaan tidak bentrok.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 38 PASS / 0 FAIL.
- `npm run build` — sukses.
- Uji langsung Supabase: `fetchQueueGuest` → `{"name":"Uji Guest US-02","partySize":3}`; baris uji dibatalkan (`cancel_queue` OK).

**Cara uji:**
1. Reset demo (`supabase/seed/reset-demo.sql`), daftar dari `/r/salted`, masuk `/r/salted/menu`.
2. Ketuk kartu mengambang → pindah ke `/r/salted/status`; dock bawah tidak tampil di halaman ini.
3. Periksa sesuai C2: tombol kembali kiri atas, avatar kanan, kartu nomor `A-xxx` + status + `Nama · N orang`, kartu estimasi + `X di depan` + pesan, kartu "intip menu", tombol merah "Batalkan Antrean" nonaktif.
4. Refresh halaman status → data tetap tampil (id di `localStorage`).
5. Kembali lewat panah kiri → `/r/salted/menu`, dock muncul lagi.
6. Ubah status di SQL Editor ke `KONFIRMASI` → tanpa refresh halaman berubah + kotak info menampilkan hitung mundur konfirmasi.
7. Ubah ke status akhir → halaman menampilkan "Antrean sudah berakhir", `localStorage` bersih.
8. Buka `/r/salted/status` tanpa antrean → tampil "Belum ada antrean tersimpan".

## 2026-12-16 — US-02 · Task 5 (awal, digantikan revisi di atas): lembar detail antrean + tempat tombol batal

**File:** `src/components/customer/QueueDetailSheet.jsx` (baru), `src/components/customer/QueueStatusCard.jsx`, `src/lib/queue.js`, `tests/queue.test.mjs`, `docs/PROGRESS.md`

**Ringkasan:**
- Kartu mengambang kini tombol: ketuk → buka lembar detail (`QueueDetailSheet`, portal ke `document.body`, `role="dialog"` + `aria-modal`).
- Lembar detail menampilkan: nama pelanggan (dari `fetchQueueName` → `select name from queue_entries`, dilindungi RLS baris sendiri), nomor besar `#A-xxx`, pill status berwarna, **Posisi** (`Urutan ke-N` + jumlah antrean di depan), **Estimasi** (`mm:ss`), dan baris hitung mundur `Countdown` bila `KONFIRMASI`/`DIPANGGIL`.
- Tutup: tombol X, klik latar gelap, atau tombol Escape. Fokus awal ke tombol tutup; scroll halaman dikunci saat lembar terbuka dan dipulihkan saat ditutup.
- Tombol **"Batalkan antrean"** disediakan dalam keadaan nonaktif (`disabled`) berwarna merah `#E53935` + catatan "Pembatalan antrean akan aktif pada pembaruan berikutnya" — fungsi sebenarnya di US-06.
- Data di lembar ikut segar karena memakai `info` live dari kartu (real-time).
- `fetchQueueName` + 2 uji unit.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 38 PASS / 0 FAIL.
- `npm run build` — sukses.
- Uji langsung Supabase lewat Node: `fetchQueueName` → `"Uji Detail US-02"`, `get_queue_info` → `MENUNGGU`, posisi 2, estimasi 45; baris uji dibatalkan lewat `cancel_queue` (OK).

**Cara uji:**
1. Daftar dari `/r/salted`, masuk `/r/salted/menu`.
2. Ketuk kartu mengambang di atas navbar → lembar detail muncul dari bawah: nama sesuai isian, `#A-xxx` besar, status **Menunggu**, **Urutan ke-N** + jumlah antrean di depan, **Estimasi** `mm:ss`.
3. Tombol "Batalkan antrean" terlihat tetapi nonaktif; catatan kecil di bawahnya tampil.
4. Tutup lewat X, ketuk latar gelap, atau tekan Escape → kembali ke halaman; navbar & kartu tetap ada.
5. Ubah status via SQL Editor ke `KONFIRMASI` saat lembar terbuka → label, warna, dan baris "Batas konfirmasi" + hitung mundur ikut berubah tanpa refresh.
6. Biarkan antrean selesai/dibatalkan dari DB → lembar & kartu menutup/hilang.
7. Cek aksesibilitas: Tab ke tombol tutup, Escape menutup, `aria-modal="true"` pada dialog.

## 2026-12-16 — US-02 · Task 4: real-time + kartu hilang saat antrean berakhir (selesai)

**File:** `src/lib/queue.js`, `src/lib/queueStatus.js`, `tests/queue.test.mjs`, `tests/queueStatus.test.mjs`, `src/components/customer/QueueStatusCard.jsx`, `src/pages/customer/CustomerLayout.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- `subscribeToQueueEntry(client, entryId, onChange)` berlangganan Supabase Realtime `postgres_changes` event `UPDATE` pada `public.queue_entries` dengan filter `id=eq.<entryId>`; mengembalikan fungsi pembersih `removeChannel`.
- `QueueStatusCard` berlangganan saat mount; tiap UPDATE memicu muat ulang `get_queue_info` (status, posisi, estimasi, tenggat ikut segar). Ada penjaga `inFlight/pending` agar event beruntun tidak menumpuk, dan cleanup melepas channel.
- `isTerminalQueueStatus` mengenali `SELESAI`, `DIBATALKAN`, `DIBATALKAN_OTOMATIS`, `DILEWATI`. Saat hasil muat berstatus akhir: `localStorage` dibersihkan, kartu tidak dirender, `onEnded` memberi tahu `CustomerLayout` → seluruh dock (kartu + navbar) hilang, padding bawah dikembalikan.
- `CustomerLayout` kini memegang `entryId` sebagai state + `handleQueueEnded` (useCallback).
- Realtime memakai sesi anonim yang tersimpan; RLS `queue_entries_select_own` membatasi pelanggan hanya ke barisnya sendiri.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 36 PASS / 0 FAIL (2 uji `subscribeToQueueEntry` + 1 uji status akhir).
- `npm run build` — sukses.
- Uji langsung Supabase (Node): daftar → subscribe → service role ubah `MENUNGGU → KONFIRMASI` → event realtime diterima (`KONFIRMASI`, `confirm_deadline_at` terisi) → ubah `KONFIRMASI → DIBATALKAN_OTOMATIS` → event diterima (`terminal: true`) → storage bersih. **Tanpa refresh.**

**Cara uji:**
1. (Bersihkan data uji) jalankan `supabase/seed/reset-demo.sql`, lalu daftar dari `/r/salted` → masuk `/r/salted/menu`.
2. Buka tab SQL Editor di samping jendela aplikasi.
3. Jalankan:
   ```sql
   update public.queue_entries
   set status = 'KONFIRMASI'
   where id = (
     select id from public.queue_entries
     where status = 'MENUNGGU'
     order by created_at desc
     limit 1
   )
   returning id, status, confirm_deadline_at;
   ```
4. **Tanpa refresh**, kartu berubah menjadi **Konfirmasi** (oranye) dengan hitung mundur "Konfirmasi dalam 04:xx".
5. Jalankan `update public.queue_entries set status = 'DIBATALKAN_OTOMATIS' where id = '<id-aktif>';` → **tanpa refresh** kartu + navbar hilang dan `localStorage` key `antre:queue:salted` terhapus.
6. Refresh → kartu tetap tidak muncul (antrean sudah berakhir).
7. Uji juga `DIPANGGIL → SEDANG_MAKAN → SELESAI`/`DILEWATI` lewat alur staf/RPC → kartu hilang saat status akhir.

## 2026-12-16 — US-02 · Task 3: posisi/estimasi atau hitung mundur dari tenggat server (selesai)

**File:** `src/lib/countdown.js` (baru), `tests/countdown.test.mjs` (baru), `src/components/Countdown.jsx` (baru), `src/lib/queue.js`, `tests/queue.test.mjs`, `src/components/customer/QueueStatusCard.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- `normalizeQueueInfo` kini ikut membawa `confirmDeadlineAt` dan `arriveDeadlineAt` dari `get_queue_info`.
- Komponen reusable `Countdown`: menerima `deadline` (timestamp ISO dari server), menghitung sisa waktu tiap detik, menampilkan `mm:ss`, berhenti di `00:00` (aria-label "Waktu habis"). Props opsional `expiredLabel` dan `className`.
- Helper murni `getRemainingMs` + `formatCountdown` (dibulatkan ke atas, aman untuk nilai kosong/tidak valid).
- Kartu mengambang:
  - `MENUNGGU` / `TERKONFIRMASI` / lainnya → **posisi + estimasi** ("X antrean di depan · mm:ss").
  - `KONFIRMASI` → "Konfirmasi dalam mm:ss" dari `confirm_deadline_at`.
  - `DIPANGGIL` → "Datang dalam mm:ss" dari `arrive_deadline_at`.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 33 PASS / 0 FAIL (3 uji countdown baru).
- `npm run build` — sukses.

**Cara uji:**
1. Daftar → di `/r/salted/menu` kartu mengambang menampilkan posisi & estimasi.
2. SQL Editor: `update public.queue_entries set status = 'KONFIRMASI' where id = '<id>';` → refresh → kartu menampilkan "Konfirmasi dalam 04:xx" dan turun tiap detik. Trigger server mengisi `confirm_deadline_at = now() + confirm_minutes`.
3. Biarkan lewat 5 menit (atau percepat `confirm_minutes` di `app_config`) → hitung mundur mencapai `00:00`.
4. `DIPANGGIL` (lewat alur staf) → kartu menampilkan "Datang dalam mm:ss" dari `arrive_deadline_at`.
5. Catatan: hitung mundur memakai jam perangkat untuk mengukur selisih terhadap timestamp server; jam perangkat yang sangat meleset akan menggeser tampilan (validasi tetap di server).

## 2026-12-16 — US-02 · Task 2: empat varian warna status (selesai)

**File:** `src/lib/queueStatus.js` (baru), `tests/queueStatus.test.mjs` (baru), `src/components/customer/QueueStatusCard.jsx`, `src/pages/customer/MenuPage.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- Peta status terpusat `getQueueStatusMeta(status)`: Menunggu `#78909C`, Konfirmasi `#F5A623`, Terkonfirmasi `#4A90D9`, Meja siap (`DIPANGGIL`) `#43A047`, plus status lain sesuai palet AGENTS.md.
- Kartu mengambang memakai aksen warna status: garis kiri 4px, pill label dengan latar lembut + titik warna. Label `DIPANGGIL` ditampilkan **"Meja siap"**.
- `MenuPage` memakai peta yang sama agar warna/label konsisten; duplikasi `STATUS_META` dihapus.
- Status tak dikenal memakai fallback aman (label status asli, abu `#78909C`).

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 30 PASS / 0 FAIL (3 uji baru peta status).
- `npm run build` — sukses.

**Cara uji:**
1. Daftar dari `/r/salted`, masuk `/r/salted/menu` → kartu mengambang beraksen abu kebiruan bertuliskan **Menunggu**.
2. Di Supabase SQL Editor: `update public.queue_entries set status = 'KONFIRMASI' where id = '<id>';` lalu refresh → kartu jadi aksen oranye, label **Konfirmasi**.
3. Lanjutkan transisi (lewat RPC/hitungan tenggat atau reset) → **Terkonfirmasi** biru `#4A90D9`, **Meja siap** hijau `#43A047`.
4. Transisi `TERKONFIRMASI`/`DIPANGGIL` tidak bisa dari SQL Editor sembarang; uji lewat alur staf/aksi RPC. Warna kartu mengambang dan kartu besar di `/r/salted/menu` harus selalu sama karena sumber peta sama.

## 2026-12-16 — US-02 · Task 1: layout global, kartu mengambang & navbar (selesai)

**File:** `src/pages/customer/CustomerLayout.jsx` (baru), `src/components/customer/QueueStatusCard.jsx` (baru), `src/components/customer/CustomerBottomNav.jsx` (baru), `src/pages/customer/OrdersPage.jsx` (baru), `src/App.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- Rute pelanggan (`/r/salted`, `/r/salted/menu`, `/r/salted/pesanan`) kini memakai `CustomerLayout` sebagai layout global.
- Navbar bawah dua tab: **Menu** (`/r/salted/menu`) dan **Pesanan** (`/r/salted/pesanan`, halaman placeholder). Tab aktif ditandai navy.
- Kartu status mengambang (`QueueStatusCard`) menempel di atas navbar, hanya tampil bila `localStorage` menyimpan id antrean. Kartu versi dasar memuat status, nomor `#A-xxx`, posisi, dan estimasi lewat `get_queue_info`; ada skeleton loading serta tombol "Coba lagi" saat error.
- Semua halaman pelanggan diberi ruang bawah (`pb-44`) agar konten tidak tertutup dock.
- Belum termasuk: varian warna status (Task 2), countdown (Task 3), real-time + sembunyi saat selesai (Task 4), lembar detail (Task 5).

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 27 PASS / 0 FAIL.
- `npm run build` — sukses.

**Cara uji:**
1. Buka `/r/salted` di ponsel, daftar sampai pindah ke `/r/salted/menu`.
2. Di bawah: navbar **Menu | Pesanan** dan kartu status mengambang di atasnya berisi status, nomor `#A-xxx`, posisi, estimasi.
3. Ketuk **Pesanan** → pindah ke `/r/salted/pesanan`, kartu tetap ada, tab Pesanan aktif.
4. Ketuk **Menu** → kembali ke `/r/salted/menu`, kartu tetap ada.
5. Refresh di halaman mana pun → kartu & navbar tetap tampil.
6. Buka DevTools → Application → Local Storage → hapus `antre:queue:salted` lalu refresh → kartu & navbar hilang (belum daftar).
7. (Opsional) Ubah status baris di tabel `queue_entries` lewat SQL Editor lalu refresh → teks status di kartu ikut berubah (real-time otomatis menyusul Task 4).

## 2026-12-16 — US-01 · Task 4: simpan antrean & halaman Menu placeholder (selesai)

**File:** `src/lib/queue.js` (baru), `tests/queue.test.mjs` (baru), `src/components/CustomerHeader.jsx` (baru), `src/pages/customer/MenuPage.jsx` (baru), `src/pages/customer/CustomerPage.jsx`, `src/components/RegistrationForm.jsx`, `src/App.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- `src/lib/queue.js`: helper sesi anonim (`ensureAnonymousSession`), submit `join_queue` dengan slug `salted` + data form bersih + `p_items: []`, simpan/baca/hapus id antrean di `localStorage` (`antre:queue:salted`), serta `fetchQueueInfo` → `get_queue_info` dengan normalisasi field.
- `CustomerPage`: submit memanggil `join_queue`, menyimpan id, lalu redirect ke `/r/salted/menu`. Tombol menampilkan spinner "Mendaftarkan…", field dikunci selama proses, error server tampil di kartu merah. Bila browser sudah menyimpan antrean, muncul tautan "Lihat antrean".
- `CustomerHeader` dipakai bersama oleh landing dan Menu agar header konsisten.
- `MenuPage` (`/r/salted/menu`): membaca id tersimpan, memuat status/nomor antrean dari server (jadi refresh tetap ingat antrean), menampilkan nomor `A-xxx`, status berwarna sesuai palet, estimasi, jumlah antrean di depan, plus keadaan kosong/loading/error dengan tombol coba lagi.
- Form: prop `disabled` untuk mengunci input saat submit berjalan.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 27 PASS / 0 FAIL (10 uji baru untuk helper antrean).
- `npm run build` — sukses.
- Uji langsung ke Supabase: `join_queue` → id `ae521f3b…`, `A-101`, `MENUNGGU`; id tersimpan di storage; `get_queue_info` mengembalikan data yang sama; baris uji dibatalkan lewat `cancel_queue` (OK) agar data demo bersih.

**Cara uji:**
1. (Sekali saja) Pastikan **Anonymous sign-ins** aktif di Supabase Dashboard → Authentication → Providers. Tanpa ini `signInAnonymously()` gagal dan pendaftaran menampilkan error.
2. `npm run dev`, buka `/r/salted` di ponsel/emulasi mobile.
3. Isi nama, jumlah orang, WhatsApp valid → klik **Gabung Antrean** → tombol berubah "Mendaftarkan…" lalu pindah ke `/r/salted/menu`.
4. Di halaman Menu, nomor antrean (mis. `#A-101`), status, dan estimasi tampil.
5. Refresh halaman → nomor antrean yang sama tetap tampil (id dibaca dari `localStorage`).
6. Cek Supabase → Table Editor → `queue_entries`: baris baru ada dengan nama/nomor telepon sesuai isian.
7. Uji input salah (nama kosong / WhatsApp `123`) → tidak ada baris baru, pesan error tampil, tidak pindah halaman.
8. Untuk demo bersih berikutnya: jalankan `supabase/seed/reset-demo.sql`.

## 2026-12-16 — US-01 · Task 3: persetujuan WhatsApp & tombol gabung (selesai)

**File:** `src/components/RegistrationForm.jsx`, `src/pages/customer/CustomerPage.jsx`, `docs/PROGRESS.md`

**Ringkasan:**
- Tambah kalimat persetujuan di bawah field WhatsApp dengan ikon perisai centang: "Kami hanya memakai nomor ini untuk memberi tahu giliranmu tiba. Tanpa pesan spam." (di atas tombol).
- Tambah satu tombol utama full-width navy **"Gabung Antrean"** + ikon panah kanan di bawah kartu form, terhubung ke form lewat `form="registration-form"` dan `type="submit"`.
- Klik tombol saat ada input salah akan memunculkan pesan error; saat valid belum memanggil server (submit `join_queue` menyusul Task 4).

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 17 PASS / 0 FAIL.
- `npm run build` — sukses.

**Cara uji:**
1. Buka `/r/salted` di ponsel; kalimat persetujuan tampil di dalam kartu form, tombol **Gabung Antrean** di bawahnya.
2. Kosongkan nama lalu klik tombol → muncul error "Nama wajib diisi".
3. Isi data valid lalu klik tombol → belum ada navigasi (menunggu Task 4), tetapi tidak ada error validasi.

## 2026-12-16 — US-01 · Task 2: formulir & validasi pendaftaran (selesai)

**File:** `src/components/RegistrationForm.jsx` (baru), `src/lib/validation.js` (baru), `src/pages/customer/CustomerPage.jsx`, `tests/validation.test.mjs` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Tambah kartu formulir di landing mengikuti desain: field **Nama Tamu** (ikon, placeholder "Contoh: Raka"), stepper **Jumlah Orang** 1–10 dengan tombol minus/plus yang nonaktif di batas, dan field **Nomor WhatsApp / HP** dengan label kecil "Notifikasi SMS/WA".
- Validasi:
  - Nama wajib diisi, maksimal 60 karakter (spasi saja ditolak).
  - Jumlah orang hanya bilangan bulat 1–10.
  - WhatsApp wajib diisi; menerima `08xx` atau `+62` (spasi/tanda hubung boleh), dinormalisasi ke digit sebelum dikirim; menolak awalan lain dan nomor terlalu pendek dengan pesan error jelas.
- Pesan error tampil saat field kehilangan fokus atau form disubmit; input error diberi `aria-invalid` + `role="alert"` agar ramah pembaca layar.
- Form memakai `id="registration-form"` dan menerima `onSubmit` agar tombol di Task 3/4 bisa memicu submit.

**Bukti verifikasi:**
- `npm run lint` — bersih.
- `npm run test:unit` — 17 PASS / 0 FAIL (9 uji baru untuk validasi).
- `npm run build` — sukses.

**Cara uji:**
1. Buka `/r/salted` di tampilan ponsel.
2. Kosongkan Nama lalu pindah fokus → muncul "Nama wajib diisi".
3. Tekan tombol `−`/`+` → jumlah berhenti di 1 dan 10.
4. Isi WhatsApp `12345` lalu pindah fokus → muncul pesan awalan `08` atau `+62`; isi `0812` → muncul pesan format tidak valid.
5. Isi `0812-3456-7890` atau `+62 812-3456-7890` → tidak ada error.

## 2026-12-16 — US-01 · Task 1: layout landing & ringkasan antrean (selesai)

**File:** `src/pages/customer/CustomerPage.jsx`, `src/components/SaltedLogo.jsx` (baru), `src/lib/summary.js` (baru), `src/index.css`, `tests/summary.test.mjs` (baru), `package.json`, `docs/PROGRESS.md`

**Ringkasan:**
- Ganti placeholder `/r/salted` menjadi layout landing mobile-first mengikuti desain HiFi: header logo + nama `salted`, logo besar dengan titik hijau, kartu ringkasan putih berisi "Waktu estimasi" dan "Jumlah antrian".
- Tambah token warna brand navy/bg/muted di Tailwind (`@theme`) agar konsisten dengan layar berikutnya.
- Data ringkasan diambil dari RPC `get_queue_summary()` lewat `fetchQueueSummary()`; hasil dinormalisasi (`total_active`, `estimate_minutes`) dan estimasi ditampilkan format durasi (`40:00`).
- Ada state memuat (skeleton), pesan error + tombol "Coba lagi" bila RPC gagal atau Supabase belum dikonfigurasi.
- Tambah uji unit Node bawaan (`npm run test:unit`) untuk normalisasi, format estimasi, dan pemanggilan RPC.

**Bukti verifikasi:**
- `npm run lint` — bersih tanpa warning.
- `npm run test:unit` — 8 PASS / 0 FAIL.
- `npm run build` — sukses.
- Data `get_queue_summary()` sebagai anon sudah diverifikasi membalas `total_active` dan `estimate_minutes`.

**Cara uji:**
1. Jalankan `npm run dev`, buka `http://localhost:5173/r/salted` di tampilan ponsel (390×844).
2. Pastikan logo, nama Salted, kartu "Waktu estimasi" dan "Jumlah antrian" tampil di satu layar tanpa overflow horizontal.
3. Nilai mengikuti data DB (`get_queue_summary()`); bila Supabase mati, muncul pesan error dan tombol "Coba lagi".

## 2026-12-15 — TS-04 · Penjadwal waktu & estimasi (selesai, terverifikasi end-to-end)

**File:** `supabase/migrations/20261215000000_schema.sql`, `supabase/seed/fast-mode.sql` (baru), `README.md`, `docs/schema.md`, `docs/status-machine.md`, `docs/PROGRESS.md`

**Ringkasan:**
- Task 1 terverifikasi tanpa ubah kode: trigger TS-02 mengisi `confirm_deadline_at = now() + confirm_minutes` saat `KONFIRMASI` dan `arrive_deadline_at = now() + arrive_minutes` saat `DIPANGGIL` dari `app_config`.
- Task 2: `get_queue_info(entry_id)` mengembalikan posisi, grup di depan, estimasi `ceil(grup_di_depan / active_tables) × dine_in_minutes`, status, nomor tampil `A-...`, dan tenggat. `get_queue_summary()` untuk landing: total aktif hari ini + estimasi pendaftar baru.
- Task 3–4: `job_mark_near_turn()` (`MENUNGGU → KONFIRMASI` bila estimasi ≤ `near_turn_minutes`) dan `job_cancel_expired()` (`KONFIRMASI → DIBATALKAN_OTOMATIS` bila lewat tenggat). Keduanya idempoten dan dijadwalkan pg_cron tiap 60 detik bila ekstensi aktif; blok jadwal dibungkus exception agar migrasi tidak gagal total.
- Task 5: `supabase/seed/fast-mode.sql` (near 2 / confirm 1 / arrive 2), batasan paket gratis + langkah uji end-to-end dicatat di README. Reset demo mengembalikan config 45/6/10/5/15.

**Hasil verifikasi (15 Des 2026):**
- `cron.job` memuat `antre_mark_near_turn` dan `antre_cancel_expired` dengan jadwal `* * * * *`, aktif.
- Uji cron sungguhan (mode cepat 2/1/2, antrean uji `A-101`): `MENUNGGU` → `KONFIRMASI` setelah ±62 detik (`confirm_deadline_at` terisi +60 detik) → `DIBATALKAN_OTOMATIS` (`end_reason=konfirmasi_lewat`) setelah ±124 detik, tanpa campur tangan perangkat.
- `get_queue_summary()` sebagai anon membalas total + estimasi (setelah perbaikan ambiguitas `restaurant_id`); config DB kembali normal 45/6/10/5/15 via reset demo.

**Cara uji:**
1. Jalankan migrasi terbaru di SQL Editor, lalu `supabase/seed/reset-demo.sql` dan `supabase/seed/fast-mode.sql`.
2. `select jobname, schedule, active from cron.job;` — harus ada `antre_mark_near_turn` & `antre_cancel_expired` tiap menit.
3. Daftar 1 antrean, tunggu ≤ 60 detik, cek status berubah sendiri ke `KONFIRMASI`. Bila pg_cron belum aktif, panggil manual `select public.job_mark_near_turn();`.
4. `get_queue_summary()` sebagai anon harus membalas total + estimasi, bukan error.

## 2026-12-15 — TS-03 · Task 5: skrip uji transisi & konkurensi (selesai, terverifikasi lintas run)

**File:** `scripts/test-status-transitions.mjs` (baru), `.env.test.example` (baru), `package.json`, `.gitignore`, `supabase/migrations/20261215000000_schema.sql`, `docs/status-machine.md`, `docs/PROGRESS.md`

**Ringkasan:**
- Skrip Node `npm run test:transitions` menjalankan: jalur utama legal `MENUNGGU → KONFIRMASI (sistem) → TERKONFIRMASI → DIPANGGIL → SEDANG_MAKAN → SELESAI`; uji ilegal (batal setelah `TERKONFIRMASI`, `confirm_arrival` dari `MENUNGGU`, `skip_customer` sebelum tenggat, B membaca/mengubah antrean A, B insert langsung); dan 4 pendaftaran paralel untuk membuktikan nomor unik (`A-...` dari `100 + queue_number`; sesi B dipakai ulang agar hemat kuota anonymous sign-in). Setiap uji mencetak `PASS`/`FAIL`/`SKIP` beserta pesan error.
- Grant `service_role` ditambahkan di migrasi (`usage`, semua tabel, semua fungsi) karena `sb_secret_...` terbaca sebagai `service_role` tetapi semula ditolak `42501 permission denied for table queue_entries`.
- Semantik dikunci mengikuti AGENTS.md + trigger TS-02: pelanggan boleh batal dari `MENUNGGU`/`KONFIRMASI`, tidak setelah `TERKONFIRMASI`; `confirm_arrival` hanya `KONFIRMASI → TERKONFIRMASI`.
- Perbaikan fungsi di migrasi: urutan cek staf setelah antrean dimuat, pesan error `cancel_queue` memakai status asli, return baris terbaru (`RETURNING`), sintaks `set search_path = ''`, grant execute RPC hanya `authenticated`.
- `supabase/test_transitions.sql` lama (placeholder SQL) diganti skrip Node yang benar-benar executable lewat REST.

**Hasil verifikasi (15 Des 2026):**
- Run pertama berhenti wajar di prasyarat (`PGRST202`) sebelum migrasi TS-03 dijalankan ke DB.
- Setelah migrasi + grant `service_role` diterapkan dan `.env.test` lokal terisi, jalur utama legal, uji ilegal, dan isolasi RLS **PASS**.
- Uji unik-nomor konkurensi **PASS pada run sebelumnya** (antrean paralel mendapat nomor tampil berbeda, format `A-...`). Pada rerun terakhir, 1 langkah konkurensi ter-`SKIP` karena cooldown rate limit anonymous sign-in — bukan kegagalan logika, dan skrip sekarang mencatatnya sebagai `SKIP` yang jelas.
- `npm run lint` sukses.

**Cara uji ulang kapan pun:** jalankan `supabase/migrations/20261215000000_schema.sql` di SQL Editor bila fungsi belum terpasang, isi `.env.test` lokal dari `.env.test.example` (jangan commit), lalu `npm run test:transitions`. Setelah uji, jalankan `supabase/seed/reset-demo.sql` bila ingin data demo bersih.

## 2026-12-15 — TS-02 · Task 4: reset demo, uji RLS, dan dokumentasi skema (selesai)

**File:** `supabase/seed/reset-demo.sql`, `docs/schema.md` (baru), `docs/SETUP-SUPABASE.md`, `docs/PROGRESS.md`

**Ringkasan:**
- `reset-demo.sql` dibuat mandiri: hapus antrean/pesanan/penghitung, pulihkan config 45/6/10/5/15 dan ketersediaan menu, lalu tampilkan ringkasan. Tidak bergantung pada `seed.sql`.
- `docs/schema.md` menjelaskan relasi, kolom penting, transisi status, matriks RLS, fungsi server, realtime, dan keputusan desain.
- Dua sesi anonim diuji lewat REST: isolasi antrean/pesanan, larangan insert langsung, larangan transisi ilegal, dan harga dihitung server — semua lolos.

**Cara uji:**
1. Jalankan `supabase/seed/reset-demo.sql`; ringkasan antrean/pesanan/item/counter = 0, menu 8, habis 1.
2. Daftar lewat `create_queue_entry()` dengan sesi anonim A; nomor kembali ke 1.
3. Dengan sesi anonim B, `select` antrean A → 0 baris; update → 0 baris; RPC ubah pesanan → `42501`.
4. Konfirmasi dari `MENUNGGU` → ditolak; pemalsuan `confirm_deadline_at` → diabaikan.

## 2026-12-15 — TS-03 · Task 2: fungsi server aksi antrean (terverifikasi di migrasi)

**File:** `supabase/migrations/20261215000000_schema.sql` (fungsi RPC baris 698–1032)

**Ringkasan:**
- Ditambahkan 7 fungsi RPC: `join_queue`, `cancel_queue`, `confirm_arrival`, `call_customer`, `seat_customer`, `skip_customer`, `finish_customer`.
- Setiap fungsi memvalidasi status asal dan memberikan pesan error Indonesia yang jelas (`42501`).
- `join_queue`: anti-bentrok nomor antrean via `queue_counters` atomik; pelanggan satu antrean aktif.
- `cancel_queue`: dilarang setelah `TERKONFIRMASI`; hanya `MENUNGGU`/`KONFIRMASI`.
- `confirm_arrival`: hanya dari status `MENUNGGU`; server mengisi `confirm_deadline_at`.
- `call_customer`: hanya staf restoran dari `TERKONFIRMASI`; mengisi `called_at` & `arrive_deadline_at`.
- `seat_customer`: hanya dari `DIPANGGIL`; mengisi `seated_at`.
- `skip_customer`: hanya staf; dilarang sebelum `arrive_deadline_at` lewat.
- `finish_customer`: hanya dari `SEDANG_MAKAN`; mengisi `finished_at` & `end_reason`.

**Status:** fungsi sudah ditambahkan ke migrasi TS-02; verifikasi lewat RPC ke database akan dilakukan di Task 5.

## 2026-12-15 — TS-02 · Task 3: seed data demo Salted (selesai)

**File:** `supabase/seed/reset-demo.sql`, `docs/schema.md` (baru), `docs/SETUP-SUPABASE.md`, `docs/PROGRESS.md`

**Ringkasan:**
- `reset-demo.sql` dibuat mandiri: hapus antrean/pesanan/penghitung, pulihkan config 45/6/10/5/15 dan ketersediaan menu, lalu tampilkan ringkasan. Tidak bergantung pada `seed.sql`.
- `docs/schema.md` menjelaskan relasi, kolom penting, transisi status, matriks RLS, fungsi server, realtime, dan keputusan desain.
- Dua sesi anonim diuji lewat REST: isolasi antrean/pesanan, larangan insert langsung, larangan transisi ilegal, dan harga dihitung server — semua lolos.

**Cara uji:**
1. Jalankan `supabase/seed/reset-demo.sql`; ringkasan antrean/pesanan/item/counter = 0, menu 8, habis 1.
2. Daftar lewat `create_queue_entry()` dengan sesi anonim A; nomor kembali ke 1.
3. Dengan sesi anonim B, `select` antrean A → 0 baris; update → 0 baris; RPC ubah pesanan → `42501`.
4. Konfirmasi dari `MENUNGGU` → ditolak; pemalsuan `confirm_deadline_at` → diabaikan.

## 2026-12-15 — TS-02 · Task 3: seed data demo Salted (selesai)

**File:** `supabase/seed/seed.sql` (baru), `docs/SETUP-SUPABASE.md`, `docs/PROGRESS.md`

**Ringkasan:**
- Restoran `salted` dengan id tetap `a0000000-…-0001` agar reset & seed staf punya rujukan stabil.
- 8 menu: Kouign-Amann, Chocolate Soufflé, Butter Croissant, Almond Croissant (**habis**), Pain au Chocolat, Cinnamon Roll, Iced Americano, Chocolate Danish. Harga masih placeholder (Rp28.000–65.000).
- `app_config`: 45 menit makan, 6 meja, 10/5/15 menit.
- Semua insert memakai `on conflict do update` → aman dijalankan berulang dan tidak menghapus antrean.
- Panduan membuat 1 akun staf demo: buat user di Supabase Auth, lalu satu baris `staff_members` memakai UID-nya.

**Hasil verifikasi (anon key, 15 Des 2026):**
- `restaurants`: Salted, aktif.
- `app_config`: 45 / 6 / 10 / 5 / 15 sesuai rencana.
- `menu_items`: 8 baris, 1 habis (Almond Croissant).
- `anon` membaca `queue_entries` → ditolak `42501 permission denied` (sesuai desain: antrean hanya lewat sesi pelanggan).

## 2026-12-15 — TS-02 · Task 2: skema data + RLS (SQL siap, menunggu dijalankan)

**File:** `supabase/migrations/20261215000000_schema.sql` (baru), `docs/PROGRESS.md`

**Ringkasan:**
- Enum `queue_status` (9 status) dan tabel `restaurants`, `staff_members`, `app_config`, `menu_items`, `queue_entries`, `orders`, `order_items`, `queue_counters`.
- `queue_number` unik per `(restaurant_id, queue_date)`; penghitung harian di `queue_counters` dinaikkan atomik lewat RPC.
- Trigger `validate_queue_transition` menegakkan seluruh transisi status, tenggat konfirmasi 5 menit, tenggat kedatangan 15 menit, dan mengisi `confirm_deadline_at`/`arrive_deadline_at`/`called_at`/`seated_at`/`finished_at`/`end_reason` di server.
- RPC `create_queue_entry()` dan `replace_order_items()`: nomor antrean, harga (`price_snapshot`), dan total dihitung server.
- RLS: pelanggan hanya melihat/mengubah antrean miliknya (`owner_id = auth.uid()`), staf (`staff_members`) akses penuh lewat `is_staff_of()`, katalog publik hanya baca, `queue_counters` tanpa akses langsung.
- Publication Realtime: `queue_entries`, `menu_items`, `app_config`, `orders`, `order_items`.

**Status:** sudah dijalankan ke project Supabase; muncul 8 tabel baru (ditambah `hello` = 9). Uji RLS dibuktikan di task 4.

**Cara uji:** buka Supabase → SQL Editor → tempel seluruh isi file migrasi → Run. Hasil benar: “Success. No rows returned”.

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
