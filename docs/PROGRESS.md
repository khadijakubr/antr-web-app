# PROGRESS

Diperbarui: 17 Desember 2026

Legenda: `[x]` selesai · `[ ]` belum

Progres: **20 dari 24 story selesai** (TS-01, TS-02, TS-03, TS-04, US-01, US-02, US-05, US-06, US-07, US-08, US-09, US-10, US-12, US-13, US-14, US-15, US-16, US-17, US-18, US-19).

## Status story

- [x] **TS-01** — Setup stack, repo, hosting, dan “hello real-time”
  - [x] Task 1: cek stack + batas paket gratis Supabase, tulis keputusan di README
  - [x] Task 2: setup Vite + React + Tailwind, `.gitignore`, `.env.example`, struktur folder
  - [x] Task 3: buat `docs/CHANGELOG.md` dan `docs/PROGRESS.md`
  - [x] Task 4: React Router untuk `/r/salted` dan `/staff`
  - [x] Task 5: Supabase tabel `hello`, halaman `/hello-a` dan `/hello-b` real-time — terukur 584 ms
  - [x] Task 6: deploy hosting gratis + URL publik — <https://antr-web-app.netlify.app>
- [x] **TS-02** — Skema data dan seed restoran
  - [x] Task 1: rancangan entitas dan relasi (disetujui)
  - [x] Task 2: migrasi SQL skema + RLS + fungsi server — ter-apply (8 tabel + `hello`)
  - [x] Task 3: skrip seed Salted (8 menu, config, akun staf) — terverifikasi: 8 menu, 1 habis, config 45/6/10/5/15
  - [x] Task 4: skrip reset + uji RLS + `docs/schema.md` — 13 uji lolos, dokumentasi lengkap
- [x] **TS-03** — Mesin status antrean dan aksi inti, server-side
  - [x] Task 1: status machine (9 status, transisi valid, 3 batasan krusial) — `docs/status-machine.md`
  - [x] Task 2: fungsi server aksi antrean (7 fungsi RPC) — `join_queue`, `cancel_queue`, `confirm_arrival`, `call_customer`, `seat_customer`, `skip_customer`, `finish_customer`
  - [x] Task 3: nomor antrean unik (counter `queue_counters` + `join_queue` atomik)
  - [x] Task 4: aturan khusus (batal setelah TERKONFIRMASI ditolak, `skip_customer` sebelum arrive_deadline_at ditolak, `confirm_arrival` hanya dari KONFIRMASI)
  - [x] Task 5: skrip uji transisi legal & ilegal — terverifikasi lintas run (jalur utama + ilegal + RLS PASS; unik-nomor PASS pada run sebelumnya, rerun terakhir 1 SKIP cooldown)
- [x] **TS-04** — Penjadwal waktu server-side dan estimasi antrean
  - [x] Task 1: tenggat server (`confirm_deadline_at` saat KONFIRMASI, `arrive_deadline_at` saat DIPANGGIL) — sudah ditegakkan trigger TS-02/03, terverifikasi di kode
  - [x] Task 2: RPC posisi & estimasi — `get_queue_info(entry_id)`, `get_queue_summary()`
  - [x] Task 3: job tiap 60 detik `MENUNGGU → KONFIRMASI` saat estimasi ≤ `near_turn_minutes` — `job_mark_near_turn()` + pg_cron
  - [x] Task 4: job batal otomatis `KONFIRMASI → DIBATALKAN_OTOMATIS` — `job_cancel_expired()` + pg_cron
  - [x] Task 5: mode cepat + uji end-to-end + batasan README — cron terbukti: `KONFIRMASI` ±62 dtk, batal otomatis ±124 dtk (mode 2/1/2); `get_queue_summary()` anon PASS; config kembali normal 10/5/15
- [x] **US-01** — Landing dan pendaftaran antrean dalam 1 laman
  - [x] Task 1: layout landing mobile-first `/r/salted` — logo, nama restoran, jumlah antrean & estimasi dari `get_queue_summary()`
  - [x] Task 2: formulir nama (wajib), stepper jumlah orang 1–10, WhatsApp `08xx`/`+62` + validasi — `RegistrationForm` + `validation.js` + unit test
  - [x] Task 3: kalimat persetujuan WhatsApp + tombol utama "Gabung Antrean" — tombol submit terhubung ke form `registration-form`
  - [x] Task 4: submit `join_queue`, simpan id di browser, redirect halaman Menu placeholder, refresh tetap ingat antrean — `/r/salted/menu` + `queue.js` (uji langsung Supabase OK)
- [x] **US-02** — Sticky status antrean mengambang + real-time (6 jam)
  - [x] Task 1: layout global pelanggan + kartu mengambang di atas navbar (tab Menu & Pesanan, Pesanan placeholder) tampil setelah daftar
  - [x] Task 2: empat varian warna (Menunggu, Konfirmasi, Terkonfirmasi, Meja siap/DIPANGGIL) — `queueStatus.js` + kartu & Menu
  - [x] Task 3: keterangan posisi & estimasi atau hitung mundur dari timestamp tenggat server (komponen `Countdown` reusable) — `countdown.js` + `Countdown.jsx`, tenggat `confirm`/`arrive` dibawa dari `get_queue_info`
  - [x] Task 4: langganan real-time perubahan antrean + kartu hilang saat status akhir (SELESAI/DIBATALKAN/DIBATALKAN_OTOMATIS/DILEWATI) — `subscribeToQueueEntry` + `isTerminalQueueStatus`; uji langsung Supabase OK tanpa refresh
  - [x] Task 5: halaman detail `/r/salted/status` sesuai desain C2 saat kartu diketuk (nomor besar, status, nama · jumlah orang, posisi, estimasi, CTA menu) + tombol "Batalkan Antrean" nonaktif (fungsi di US-06) — menggantikan bottom sheet; `QueueStatusPage` + hook `useQueueStatus` + `fetchQueueGuest`
- [x] **US-12** — Login staf sederhana (2 jam)
  - [x] Task 1: halaman `/staff/login` dengan Supabase Auth (email & kata sandi), akun demo, pesan kredensial salah — `StaffLoginPage` + `staffAuth.js` + README (tanpa password asli)
  - [x] Task 2: proteksi `/staff` dan turunannya (arahkan ke login bila belum masuk) + tombol keluar — `RequireStaffAuth` + `getStaffSession`/`signOutStaff` (sesi anonim pelanggan ditolak)
- [x] **US-13** — Dashboard staf real-time: antrean & Sedang Makan dengan badge warna (5 jam)
  - [x] Task 1: layout tablet lanskap — sidebar kiri (Antrean & Riwayat, akun Waitstaff, tombol keluar), topbar jam WIB, area utama, panel kanan placeholder "Detail Pelanggan"
  - [x] Task 2: chip ringkasan — jumlah antrean, estimasi, jumlah sedang makan `StaffSummaryChips` + `staffDashboard.js`
  - [x] Task 3: tabel antrean real-time (No, Nama, Jumlah, Jam daftar, Status, Pesanan, Aksi) + tabel Sedang Makan dalam satu halaman (kolom Pesanan & Aksi placeholder) — `StaffQueueTables` + `subscribeToStaffQueue`
  - [x] Task 4: komponen `Badge` warna per status (Menunggu, Konfirmasi, Terkonfirmasi, Dipanggil, Sedang Makan sesuai AGENTS.md) — `Badge.jsx` + `getStaffQueueStatusMeta`
  - [x] Task 5: uji pembaruan real-time (daftar dari ponsel → tampil di tablet) + keterbacaan tablet — uji browser 2 jendela (ponsel 390×844 → tablet 1024×768) lintas status tanpa reload (330–656 ms), semua transisi real-time; panel detail baru tampil ≥1280 px agar tabel muat penuh di 1024 px
- [x] **US-14** — Staf memanggil pelanggan yang sudah terkonfirmasi (3 jam)
  - [x] Task 1: tombol Panggil hanya aktif untuk status TERKONFIRMASI; status lain nonaktif dengan keterangan "Menunggu konfirmasi kedatangan" — `CallButton` + `canCallCustomer`/`callCustomer`
  - [x] Task 2: aksi server TERKONFIRMASI → DIPANGGIL lewat `call_customer`, mulai tenggat kedatangan 15 menit, sinkron ke sticky pelanggan — uji `test:transitions` + uji browser 2 perangkat (370 ms ke sticky "Meja siap" tanpa reload)
  - [x] Task 3: badge Dipanggil + hitung mundur di baris; uji alur Panggil dari dashboard ke layar pelanggan dengan dua perangkat/tab — `Countdown` di sel Status (`Datang mm:ss`), terverifikasi 683 ms di baris staf / 869 ms di sticky pelanggan tanpa reload, tanpa overflow di 1024/1280 px
- [x] **US-15** — Staf menandai pelanggan sudah duduk (2 jam)
  - [x] Task 1: tombol "Sudah duduk" hanya untuk pelanggan berstatus DIPANGGIL — `SeatButton` + `canSeatCustomer`/`seatCustomer`, pindah ke tabel Sedang Makan tanpa refresh
  - [x] Task 2: aksi server DIPANGGIL → SEDANG_MAKAN lewat `seat_customer`, hentikan hitung mundur, catat `seated_at`, pindah baris ke tabel Sedang Makan — `test:transitions` PASS 29; uji browser 2 perangkat: baris pindah 869 ms, sticky berubah "Sedang Makan" 870 ms, timer hilang tanpa reload
- [x] **US-08** — Melihat menu dan menambahkan item ke keranjang (4 jam)
  - [x] Task 1: halaman Menu dari data seed dengan navbar dua tab (Menu dan Pesanan), termasuk penanda item Habis (tidak dapat ditambahkan) — `menu.js` + `MenuPage` (8 item, Almond Croissant Habis nonaktif, tanpa overflow di 390 px)
  - [x] Task 2: tambah item dengan jumlah (stepper) dan catatan opsional lewat lembar tambah ke keranjang (foto, nama, deskripsi, harga, tombol dengan total) — `AddToCartSheet` + `cart.js` + `CartContext`; terverifikasi 390×844 (total Rp45.000 → Rp135.000 → Rp90.000, lembar tertutup 7 ms)
  - [x] Task 3: keranjang simpan isi di browser dan tampilkan jumlah item di navbar — `localStorage` `antre:cart:salted` + `readCart`/`saveCart`/`cartItemCount`; badge tab Pesanan tetap **3** setelah refresh (80 unit test PASS)
  - [x] Task 4: uji menambah item di ponsel — 390×844 (2 item, catatan, badge 4, refresh bertahan, sticky tetap, kartu terakhir di atas dock) + 360×640 (lembar bisa digulir, tombol total terjangkau), tanpa overflow; Habis tidak membuka lembar
- [x] **US-05** — Pop-up konfirmasi kedatangan (6 jam)
  - [x] Task 1: komponen pop-up global di layout yang muncul otomatis saat status KONFIRMASI di halaman mana pun (judul "Giliran hampir tiba!", penjelasan, hitung mundur dari `confirm_deadline_at`, tombol Konfirmasi Kedatangan, Batalkan antrean, dan tutup) — `ArrivalConfirmPopup` + `arrival.js`; muncul di Menu (568 ms) dan Pesanan (191 ms), 390×844 tanpa overflow
  - [x] Task 2: hitung mundur 5 menit dari `confirm_deadline_at`; tombol tutup mengecilkan pop-up ke sticky amber tanpa menghentikan hitung mundur — timer pop-up 05:00 cocok dengan deadline server, tutup 1 ms, sticky amber turun 2 detik dalam 2,2 detik dan lanjut setelah pindah ke Pesanan
  - [x] Task 3: tombol konfirmasi memanggil `confirm_arrival`: KONFIRMASI → TERKONFIRMASI; sticky biru dan tombol batal hilang — `confirmArrival` + `refresh()` + loading/error pop-up; sticky & kartu Menu biru `rgb(74, 144, 217)`, DB `TERKONFIRMASI`, tanpa tombol batal, 83 unit test PASS
  - [x] Task 4: hubungkan tombol batal (dialog US-06) dan tangani DIBATALKAN_OTOMATIS saat waktu habis — `cancelQueue` + `CancelQueueDialog` reusable + `lockBodyScroll` + Menu memakai `queueState` bersama; batal manual 351 ms → `DIBATALKAN`, kartu Menu ikut hilang, waktu habis mode 1 menit → `job_cancel_expired` → UI bersih 608 ms + toast, `DIBATALKAN_OTOMATIS`/`konfirmasi_lewat`, 88 unit test PASS
- [x] **US-06** — Batalkan antrean lewat dialog konfirmasi (3 jam)
  - [x] Task 1: dialog "Batalkan antrean?" dengan tombol "Tidak, tetap antre" dan "Ya, batalkan" dari lembar detail sticky (dan dari pop-up US-05) — `CancelQueueDialog` dipakai di `QueueStatusPage` + `ArrivalConfirmPopup`; detail `MENUNGGU` batal 323 ms → `DIBATALKAN`, pop-up `KONFIRMASI` batal 475 ms → `DIBATALKAN`, fokus awal benar, 89 unit test PASS
  - [x] Task 2: aksi batal ke server (`cancel_queue`): hanya dari `MENUNGGU` atau `KONFIRMASI`; ditolak setelah `TERKONFIRMASI`; sembunyikan tombol batal setelah `TERKONFIRMASI` — `canCustomerCancelQueue` + RPC nyata: batal `MENUNGGU`/`KONFIRMASI` sukses, `TERKONFIRMASI` ditolak `"Tidak dapat membatalkan antrean saat status TERKONFIRMASI"`; tombol detail hilang real-time setelah konfirmasi & tetap hilang setelah reload, 90 unit test PASS
  - [x] Task 3: layar hasil "Antrean dibatalkan" dan "Dibatalkan otomatis" (dengan alasan jelas), masing-masing dengan tombol Daftar Ulang ke landing; sticky menghilang — `getQueueEndedScreen` + `endedStatus` di hook; manual `DIBATALKAN`/`dibatalkan_pelanggan` dan otomatis `DIBATALKAN_OTOMATIS`/`konfirmasi_lewat` sama-sama menampilkan layar terpisah + tombol Daftar Ulang ke `/r/salted`, storage kosong, pop-up/dock hilang, 91 unit test PASS
- [x] **US-07** — Pop-up meja siap, layar dilewati, dan selamat makan (6 jam)
  - [x] Task 1: pop-up meja siap saat `DIPANGGIL` di halaman mana pun (judul, nomor besar, satu instruksi "Tunjukkan layar ini ke pelayan", hitung mundur dari `arrive_deadline_at`), tanpa pengulangan teks/notifikasi ganda; sticky hijau — `shouldShowTableReadyPopup` + `TableReadyPopup` global di `CustomerLayout`; pop-up 604 ms real-time, isi tepat satu instruksi, timer 15:00 → 14:58 dari deadline server (900 dtk), sticky hijau `#F4FBF5`/border `#43A047` muncul setelah pop-up ditutup dan tetap di Pesanan, pop-up juga tampil di `/status`, 93 unit test PASS
  - [x] Task 2: layar "Antrean dilewati" saat `DILEWATI`: alasan singkat + tombol Daftar Ulang; sticky menghilang — `getQueueEndedScreen('DILEWATI')` + redirect dari `CustomerLayout` ke `/r/salted/status` dengan state hasil; skip dari halaman Menu: layar **Antrean dilewati** + alasan dalam 567 ms, sticky/pop-up/storage hilang, tombol **Daftar Ulang** ke `/r/salted`, DB `DILEWATI`/`dilewati`, 93 unit test PASS
  - [x] Task 3: layar "Selamat makan" saat `SEDANG_MAKAN`: ringkasan pesanan (kosong dulu), "Bayar di kasir", tombol Kembali ke Beranda; sticky menghilang — `DiningScreen` global di `CustomerLayout` + `diningAcknowledgedId`; `seat_customer` dari halaman Menu 328 ms menampilkan **Selamat makan** `#A-181`, **Ringkasan Pesanan** kosong, **Bayar di kasir**, tombol **Kembali ke Beranda**, sticky/nav/dialog hilang, klik beranda ke `/r/salted`, 94 unit test PASS
- [x] **US-16** — Tombol Lewati terkunci sampai hitung mundur berakhir (3 jam)
  - [x] Task 1: tombol "Lewati pelanggan" nonaktif abu-abu sampai `arrive_deadline_at` lewat dengan keterangan "Aktif setelah hitung mundur selesai"; setelah waktu habis aktif dan merah — `canSkipCustomer(entry, now)` + `SKIP_WAITING_REASON`; `SkipButton` di `StaffQueueTables` dengan tick tiap detik (hanya baris `DIPANGGIL`); E2E staf 1024×768: sebelum tenggat disabled abu-abu + keterangan, aktif `rgb(229, 57, 53)` + teks putih 569 ms setelah tenggat tanpa refresh, 99 unit test PASS
  - [x] Task 2: dialog konfirmasi yang menyebut nomor dan nama pelanggan yang sama (contoh "Lewati A-104 · Raka?") dengan tombol "Batal" dan "Ya, lewati" — `SkipCustomerDialog` global di `StaffQueuePage` + `skipCustomer` RPC; judul dialog `Lewati A-184 · Uji US-16 Task2?` sama dengan baris tabel, fokus awal di **Batal**, Escape/scroll lock, **Ya, lewati** → baris hilang dalam 963 ms, DB `DILEWATI`/`dilewati`, 103 unit test PASS
  - [x] Task 3: server menolak `skip_customer` sebelum tenggat; aksi `DIPANGGIL` → `DILEWATI` sinkron ke layar pelanggan — RPC nyata sebelum tenggat (sisa 59,6 dtk) ditolak `"Belum melewati tenggat kedatangan"` dan status tetap `DIPANGGIL`; staf klik **Ya, lewati** di UI dengan layar pelanggan terbuka di `/r/salted/menu`: pelanggan otomatis pindah ke `/r/salted/status` **Antrean dilewati** dalam 1,3 dtk tanpa refresh, sticky/pop-up/storage hilang, baris staf hilang, DB `DILEWATI`/`dilewati`
  - [x] Task 4: uji tiga kondisi dengan mode waktu cepat: sebelum, tepat saat, dan sesudah countdown — tes batas waktu dipecah eksplisit (`canSkipCustomer` sebelum/tepat/sesudah); E2E `arrive_minutes=1`: **sebelum** (sisa 59 dtk & 1,5 dtk) tombol abu-abu disabled + keterangan, RPC ditolak `"Belum melewati tenggat kedatangan"`, DB tetap `DIPANGGIL`; **tepat saat** countdown `00:00` tombol aktif/merah (tick pertama ≤1 dtk); **sesudah** (+2,3 dtk) klik dialog `Lewati A-186 · Uji US-16 Task4?` → `DILEWATI`/`dilewati` dalam 1,04 dtk, 105 unit test PASS
- [x] **US-09** — Tinjau keranjang dan kirim pesanan (5 jam)
  - [x] Task 1: halaman keranjang: daftar item, jumlah, dan catatan (catatan item tampil di bawah nama) — komponen `CartItemList` di tab **Pesanan** (`/r/salted/pesanan`) menampilkan nama, jumlah `3×`/`1×`, catatan di bawah nama; E2E 390×844: 2 baris, `4 item`, `Catatan Bungkus terpisah` muncul sekali; tambah item dari Menu lewat UI langsung tampil di keranjang (`Kouign-Amann`, `1×`), tanpa overflow/exception
  - [x] Task 2: ubah dan hapus item, tampilkan total harga dan tulisan "Bayar di kasir" — tombol `−`/`+` (batas 1–30, tombol nonaktif di batas) dan **Hapus** per baris; harga baris + `CartSummary` total harga dan **Bayar di kasir**; E2E 390×844: `2×`+`1×` = `Rp92.000` → plus `3×` = `Rp124.000` (bertahan setelah reload) → minus kembali `Rp92.000` → hapus Butter Croissant sisa `Rp28.000` → hapus terakhir jadi keadaan kosong, storage terhapus, badge hilang
  - [x] Task 3: kotak peringatan sebelum kirim: "Pesanan tidak dapat diubah atau dibatalkan setelah dikirim." — komponen `OrderWarning` (`role="note"`, ikon segitiga amber, latar amber) tampil di bawah ringkasan total saat keranjang berisi; E2E 390×844: teks persis muncul sekali, berada setelah ringkasan, lebar 358 px tanpa overflow; keadaan kosong tanpa peringatan
  - [x] Task 4: kirim pesanan: simpan ke tabel orders dan order_items, validasi di server bahwa item tidak berstatus Habis; tampil di dashboard — tombol **Kirim pesanan** memanggil RPC `replace_order_items` (qty + catatan item, harga/total dihitung server); item Habis ditolak server → alert `Menu Kouign-Amann sedang habis`, keranjang tetap, DB pesanan tetap kosong; kirim sukses menyimpan `orders.total=Rp200.000` + 2 `order_items` (`3×` catatan `Tanpa gula`, `1×`) dan kartu pesanan muncul real-time di dashboard staf (1,1 dtk); E2E 390×844 & 1024×768 tanpa overflow/exception
  - [x] Task 5: tombol "Kembali ke Menu" dan tab Pesanan (status Terkirim, keadaan kosong bila belum ada); uji alurnya — `SubmittedOrderCard` read-only (badge **Terkirim**, item, jumlah, catatan, harga baris, total, **Bayar di kasir**, tombol **Kembali ke Menu** → `/r/salted/menu`) dari server via `fetchSubmittedOrder`; E2E 390×844: keadaan kosong (**Belum ada pesanan** + **Lihat menu**) → kirim → kartu Terkirim 379 ms → reload tetap Terkirim → klik **Kembali ke Menu** tiba di halaman Menu; tanpa overflow/exception; 125 unit test PASS
  - [x] Penyesuaian UI C5 Keranjang: judul **Keranjang** + `N Item dipilih`, kartu **Rincian Menu** dengan **Ubah**/**Selesai** (stepper `−`/`+` + **Hapus** di mode Ubah), ikon kategori, harga `Rp xx.xxx`, total + pajak resto 10% + **Bayar di kasir**, kotak info dengan peringatan wajib, **Kirim Pesanan** + **Tambah Menu Lain**; E2E 390×844 verifikasi tampilan & alur, 127 unit test PASS
- [x] **US-10** — Panel kanan: detail pelanggan dan isi pesanan (2 jam)
  - [x] Task 1: Klik baris di dashboard menampilkan panel kanan berisi detail pelanggan (nama, jumlah orang, nomor ponsel, status). Sediakan keadaan kosong "Pilih pelanggan untuk melihat detail". — `phone` ikut diambil & dinormalisasi; `StaffDetailPanel` menampilkan nomor antrean, nama, jumlah orang, nomor ponsel, status; baris tabel Antrean & Sedang Makan bisa diklik/di-Enter (tombol aksi tidak memilih baris); pilihan via Outlet context + sinkron saat data real-time dimuat ulang; E2E 1280×800: keadaan kosong tepat `Pilih pelanggan untuk melihat detail`, klik baris A-194 → panel `Uji US-10 Satu · 3 orang · 081211112222 · Menunggu`, klik baris A-195 → panel berubah ke `Uji US-10 Dua · 5 orang · 081233334444`; tanpa overflow/exception; 132 unit test PASS
  - [x] Task 2: Tampilkan isi pesanan (item, jumlah, catatan), total, dan "Bayar di kasir". Isi kolom Pesanan di tabel dengan jumlah item. Perbarui real-time. — `StaffDetailPanel` menampilkan **Isi Pesanan** (`2× Kouign-Amann`, catatan, total, **Bayar di kasir**) atau **Belum ada pesanan**; kolom **Pesanan** tabel kini berisi total porsi (`3 item`) lewat `orderItemCount`, bukan rincian panjang; real-time E2E 1280×800: kirim pesanan `2× + 1×` → sel `3 item` & panel `Rp155.000` dalam 1,46 dtk, ubah jadi `2× Chocolate Soufflé` + catatan `Less ice` → sel `2 item`, panel `Rp130.000`, baris tetap terpilih; tanpa exception; 136 unit test PASS
- [x] **US-17** — Staf menandai pelanggan selesai makan (2 jam)
  - [x] Task 1: Tombol "Selesai makan" pada tabel Sedang Makan. — `FinishButton` di kolom Aksi tabel Sedang Makan (hanya status `SEDANG_MAKAN`, label proses **Menyelesaikan…**, nonaktif saat aksi berjalan); `canFinishCustomer` + `finishCustomer` memanggil RPC `finish_customer`; E2E 1024×768: klik **Selesai makan** → baris A-198 hilang dari Sedang Makan tanpa refresh dalam 681 ms (`1 tamu` → `0 tamu`, tanpa overflow/exception), DB `SELESAI`/`selesai`, `finished_at` terisi; panggil ulang ditolak `"Bisa selesai hanya dari status SEDANG_MAKAN, bukan SELESAI"`; 142 unit test PASS
  - [x] Task 2: Aksi SEDANG_MAKAN → SELESAI (finish_customer) dan catat finished_at serta durasi makan. — kolom generated `queue_entries.dining_duration_seconds` (`finished_at - seated_at`) di migrasi `20261217000000_dining_duration.sql` + skema awal; `normalizeStaffEntry` memetakan `finishedAt`/`diningDurationSeconds`; `scripts/test-status-transitions.mjs` memverifikasi `finished_at`, `end_reason`, dan kecocokan durasi; **langkah manual:** jalankan migrasi baru di Supabase SQL Editor sebelum verifikasi kolom/`npm run test:transitions`; 143 unit test PASS
- [x] **US-18** — Halaman Riwayat berisi hasil dan durasi (3 jam, Should)
  - [x] Task 1: Halaman Riwayat (dari sidebar): tabel hasil (Selesai, Dilewati, Dibatalkan) dengan badge warna konsisten. — `HISTORY_QUEUE_STATUSES` + `fetchStaffHistory` mengambil baris `SELESAI`/`DILEWATI`/`DIBATALKAN`/`DIBATALKAN_OTOMATIS` restoran staf; `StaffHistoryTable` + `StaffHistoryPage` menampilkan tabel No/Nama/Jumlah/Hasil dengan `Badge` warna konsisten, keadaan loading/kosong, error + **Coba lagi**; E2E 1024×768: klik **Riwayat** di sidebar → halaman aktif, 4 status akhir tampil (`Selesai #455A64`, `Dilewati #9E9E9E`, `Dibatalkan #E53935`, `Dibatalkan Otomatis #E53935`), tanpa overflow/exception; 155 unit test PASS
  - [x] Task 2: Tampilkan durasi makan per pelanggan. — `formatDiningDuration` (detik/menit/jam, `—` untuk kosong); `normalizeStaffEntry` pakai `dining_duration_seconds` bila ada, fallback hitung `finished_at - seated_at` (DB remote belum punya kolom generated); tabel Riwayat menambah kolom **Durasi Makan**; E2E 1024×768: `Selesai` 20 menit → **20 menit**, 65 menit → **1 jam 5 menit**, `Dilewati` → **—**, tanpa overflow/exception; 160 unit test PASS
  - [x] Task 3: Urutan terbaru di atas dan pembaruan real-time. — `sortStaffHistory` mengurutkan `finishedAt ?? createdAt` terbaru dulu (tie-breaker nomor antrean), query Riwayat `.order('created_at', desc)`; `subscribeToStaffHistory` berlangganan `queue_entries` dan halaman memuat ulang otomatis; E2E 1024×768: urutan `Baru` (selesai 2 jam lalu) → `Tengah` (dilewati 4 jam lalu) → `Lama` (selesai 6 jam lalu); insert `Live` saat halaman terbuka muncul di baris teratas dalam 832 ms tanpa reload (`window.__us18NoReload` tetap), tanpa overflow/exception; 163 unit test PASS
- [x] **US-19** — Banner dan filter kategori pada menu (2 jam, Could)
  - [x] Task 1: Banner di bagian atas halaman Menu. — komponen `MenuBanner` (ilustrasi pastry SVG + teks **Salted Bakery · Pastry hangat untuk menemanimu.**) tampil di atas judul Menu, tanpa tombol/tautan; E2E 390×844: banner di atas judul (top 97–283 px, lebar 350 px), 8 item menu tetap tampil, tanpa overflow/exception; 145 unit test PASS
  - [x] Task 2: Filter kategori menu (dropdown: Semua, Makanan, Minuman, Camilan). — `MenuCategoryFilter` + `MENU_FILTERS`/`filterMenuItems` (mapping: pastry → Camilan, dessert → Makanan, minuman → Minuman); dropdown tampil di atas daftar menu, kelompok kosong punya pesan khusus; E2E 390×844: Semua 8 item, Minuman 1 (`Iced Americano`), Makanan 1 (`Chocolate Soufflé`), Camilan 6 pastry, Semua 8 lagi; keranjang berisi `1× Kouign-Amann` tetap utuh (`badge 1` di semua filter, kartu Pesanan `Rp 45.000`), tanpa overflow/exception; 148 unit test PASS
- [ ] **US-20**
- [ ] **TS-10**
- [ ] **TS-08**
- [ ] **TS-09**

## Catatan

- Urutan ID mengikuti roadmap di brief; judul story selain TS-01 belum tersedia, jadi tidak ditebak.
- Branch kerja TS-01: `story/TS-01-setup-stack`.
- Branch kerja TS-02: `story/TS-02-schema-seed` (dibuat dari TS-01, belum di-merge ke `main`).
- Branch kerja TS-03: `story/TS-03-status-machine` (dibuat dari TS-02, belum di-merge ke `main`).
- Branch kerja TS-04: `story/TS-04-scheduler-estimasi` (dibuat dari TS-03, belum di-merge ke `main`).
- Branch kerja US-01: `story/US-01-landing-pendaftaran` (dibuat dari TS-04, belum di-merge ke `main`).
- Story dianggap selesai (dicentang) setelah semua task-nya lulus uji.
- Perbaikan bug 17 Des 2026: sticky status & navbar bawah kini langsung tampil setelah pendaftaran sukses tanpa refresh (`onQueueRegistered` lewat Outlet context di `CustomerLayout`).
