# Mesin Status Antrean (Status Machine)

Dokumen ini mendefinisikan seluruh status antrean, transisi yang valid, dan siapa (pelanggan/staf/sistem) yang berwenang melakukan transisi. Semua aturan ini ditegakkan oleh trigger `validate_queue_transition` di database (migrasi TS-02).

## 1. Enum status

Tabel `queue_entries.status` bertipe `public.queue_status` dengan 9 nilai:

| Nilai | Teks | Deskripsi |
| --- | --- | --- |
| `MENUNGGU` | Menunggu | Pelanggan baru mendaftar, belum konfirmasi |
| `KONFIRMASI` | Konfirmasi | Giliran pelanggan mendekati; pelanggan diminta konfirmasi kedatangan |
| `TERKONFIRMASI` | Terkonfirmasi | Pelanggan telah mengkonfirmasi kedatangan |
| `DIPANGGIL` | Dipanggil | Staf telah memanggil pelanggan |
| `SEDANG_MAKAN` | Sedang Makan | Pelanggan sedang makan |
| `SELESAI` | Selesai | Selesai makan, antrean selesai |
| `DIBATALKAN` | Dibatalkan | Pelanggan membatalkan antreannya |
| `DIBATALKAN_OTOMATIS` | Dibatalkan Otomatis | Sistem membatalkan karena tenggat waktu lewat |
| `DILEWATI` | Dilewati | Staf telah melewati pelanggan (terlambat datang) |

## 2. Transisi valid

Setiap transisi di bawah ini **wajib** melalui trigger `public.validate_queue_transition()` (terdiri dari fungsi `validate_queue_transition()` dan pola pemanggilan di aplikasi). Transisi yang tidak terdaftar atau dilawan trigger akan dilembar dengan error `42501`.

### 2.1 Dari sisi pelanggan (anonim sign-in)

| Dari | Ke | Catatan |
| --- | --- | --- |
| `MENUNGGU` | `DIBATALKAN` | Sistem mengisi `end_reason = 'dibatalkan_pelanggan'`. |
| `KONFIRMASI` | `DIBATALKAN` | Sistem mengisi `end_reason = 'dibatalkan_pelanggan'`. |
| `KONFIRMASI` | `TERKONFIRMASI` | Pelanggan menekan konfirmasi hanya sebelum `confirm_deadline_at`. Setelah `TERKONFIRMASI`, pelanggan tidak dapat membatalkan. |

### 2.2 Dari sisi staf (login Supabase Auth)

| Dari | Ke | Catatan |
| --- | --- | --- |
| `TERKONFIRMASI` | `DIPANGGIL` | Sistem mengisi `called_at = now()` dan `arrive_deadline_at = now() + arrive_minutes`. |
| `DIPANGGIL` | `SEDANG_MAKAN` | Sistem mengisi `seated_at = now()`. |
| `DIPANGGIL` | `DILEWATI` | **Hanya boleh** jika `now() >= arrive_deadline_at`. Sistem mengisi `end_reason = 'dilewati'`. |
| `SEDANG_MAKAN` | `SELESAI` | Sistem mengisi `finished_at = now()`, `end_reason = 'selesai'`, dan `dining_duration_seconds = finished_at - seated_at` (generated column). |

### 2.3 Dari sisi sistem (job terjadwal / service role)

| Dari | Ke | Catatan |
| --- | --- | --- |
| `MENUNGGU` | `KONFIRMASI` | Saat estimasi tunggu ≤ `near_turn_minutes`. Server mengisi `confirm_deadline_at = now() + confirm_minutes`. |
| `KONFIRMASI` | `DIBATALKAN_OTOMATIS` | Jika `now() > confirm_deadline_at` dan pelanggan belum konfirmasi. |

### 2.4 Transisi "ke tempat lain"

| Dari | Ke | Diusahankan? | Catatan |
| --- | --- | --- | --- |
| `MENUNGGU` | `SEDANG_MAKAN` | ❌ | Lewati langkah tengah, tidak logis. |
| `KONFIRMASI` | `SELESAI` | ❌ | Harus melalui `TERKONFIRMASI` → `DIPANGGIL` → `SEDANG_MAKAN`. |
| `SELESAI` | mana pun | ❌ | Status akhir, tidak bisa diubah. |
| `DIBATALKAN` | mana pun | ❌ | Status akhir. |
| `DIBATALKAN_OTOMATIS` | mana pun | ❌ | Status akhir. |
| `DILEWATI` | mana pun | ❌ | Status akhir. |

## 3. Batasan krusial

### 3.1 Pelanggan tidak dapat batal setelah `TERKONFIRMASI`

- `MENUNGGU` → `DIBATALKAN` dan `KONFIRMASI` → `DIBATALKAN` **diterima** (pelanggan pemilik antrean).
- `TERKONFIRMASI` → `DIBATALKAN` **ditolak** oleh trigger/RPC.
- Selama status `TERKONFIRMASI`, `DIPANGGIL`, `SEDANG_MAKAN`, `SELESAI`, `DIBATALKAN`, `DIBATALKAN_OTOMATIS`, `DILEWATI`, pelanggan tidak boleh mengubah apa-apa di antreannya. Updateranya akan dilembar error `42501`.

### 3.2 `skip_customer` dilarang sebelum `arrive_deadline_at` lewat

- Fungsi `call_customer` mengisi `called_at = now()` dan `arrive_deadline_at = now() + arrive_minutes`.
- Transisi `DIPANGGIL` → `DILEWATI` hanya boleh jika `now() >= arrive_deadline_at`.
- Jika staf mencoba `DILEWATI` sebelum tenggat waktu, trigger menolak dengan pesan: *"Belum melewati tenggat kedatangan"* (error `42501`).

### 3.3 `confirm_deadline_at` dihitung oleh server

- `MENUNGGU` → `KONFIRMASI` → `confirm_deadline_at = now() + confirm_minutes`.
- Semua nilai lain diisi oleh trigger atau biarkan `null`.

## 4. Ringkasan tabel transisi

| Dari | Ke | Oleh | Validasi tambahan |
| --- | --- | --- | --- |
| MENUNGGU | KONFIRMASI | sistem | `confirm_deadline_at` diisi |
| MENUNGGU | DIBATALKAN | pelanggan | — |
| KONFIRMASI | DIBATALKAN | pelanggan | — |
| KONFIRMASI | DIBATALKAN_OTOMATIS | sistem | `now() > confirm_deadline_at` |
| KONFIRMASI | TERKONFIRMASI | pelanggan | `now() <= confirm_deadline_at` |
| TERKONFIRMASI | DIPANGGIL | staf | — |
| DIPANGGIL | SEDANG_MAKAN | staf | — |
| DIPANGGIL | DILEWATI | staf | `now() >= arrive_deadline_at` |
| SEDANG_MAKAN | SELESAI | staf | — |
| SELESAI | — | — | Status akhir |
| DIBATALKAN | — | — | Status akhir |
| DIBATALKAN_OTOMATIS | — | — | Status akhir |
| DILEWATI | — | — | Status akhir |

## 5. Bukti uji (15 Desember 2026)

Diuji dari REST API memakai dua sesi anonim (A dan B):

| Uji | Hasil |
| --- | --- |
| A mendaftar antrean + 2 Kouign-Amann | nomor **1**, total **Rp90.000** |
| B baca antrean A | **0 baris** |
| B ubah antrean A | **0 baris** |
| B ubah pesanan A lewat RPC | ditolak `42501` |
| A insert langsung ke `queue_entries` | ditolak `42501` |
| Pesan menu habis | ditolak |
| Konfirmasi dari `MENUNGGU` | ditolak (transisi tidak sah) |
| A memalsukan `confirm_deadline_at` | diabaikan, nilai tetap `null` |
| A ubah pre-order sendiri | total jadi **Rp45.000** |
| A batalkan antrean (dari `MENUNGGU`) | `DIBATALKAN` / `dibatalkan_pelanggan` |
| A batalkan antrean (dari `TERKONFIRMASI`) | **ditolak** |
| A mengubah antrean setelah selesai | ditolak |
| `anon` (tanpa sesi) membaca `queue_entries` | ditolak `42501` |

## 6. Keputusan desain

- **Harga integer rupiah** — tidak ada pembulatan desimal; `price_snapshot` menjaga riwayat.
- **Nomor antrean per hari** — unik pada `(restaurant_id, queue_date)`; besok mulai dari 1 lagi.
- **Penghitung di tabel** — sequence PostgreSQL tidak bisa reset harian; `queue_counters` dinaikkan dengan `on conflict do update` yang atomik.
- **Validasi di database** — RLS membatasi baris, trigger membatasi transisi, RPC menghitung angka. UI hanya menampilkan.
- **Satu antrean aktif per pelanggan** — mencegah satu orang mengambil beberapa nomor.
- **Warna aksen tidak di database** — cukup konstanta di kode selama MVP satu restoran.

## 7. Batasan saat ini

- Job terjadwal TS-04 berjalan lewat fungsi `job_mark_near_turn()` dan `job_cancel_expired()` yang dijadwalkan pg_cron tiap 60 detik bila ekstensi aktif; keduanya idempoten (hanya menyentuh status yang cocok) dan bisa dipanggil manual dari SQL Editor untuk uji.
- Belum ada UI antrean/menu; `docs/schema.md` baru kontrak datanya.
- Akun staf demo belum dibuat; dibutuhkan saat menguji layar staf.
- Dua user anonim sisa pengujian ada di `auth.users` (tidak mengganggu).
- Tabel `hello` masih ada sebagai artefak TS-01.
