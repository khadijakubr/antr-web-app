# antré — Aturan Proyek

## Produk
antré adalah web app antrean restoran dine-in berbasis QR code dengan pre-order. MVP: satu restoran contoh (Salted) dengan data seed.
- Pelanggan (ponsel): rute /r/salted, tanpa akun. Notifikasi hanya sticky status dan pop-up di aplikasi (tidak ada WhatsApp di MVP).
- Staf (tablet lanskap): rute /staff, login sederhana.
- Pembayaran hanya di kasir (tidak ada pembayaran di aplikasi).
- Teks antarmuka berbahasa Indonesia. Nama variabel, fungsi, dan tabel dalam bahasa Inggris. Komentar kode singkat dalam bahasa Indonesia.

## Stack (default; dapat diubah di TS-01)
React (Vite, JavaScript) + Tailwind CSS + Supabase (PostgreSQL, Realtime, job terjadwal). Pengguna adalah pemula web: jelaskan konsep baru dengan bahasa sederhana.

## Status antrean
MENUNGGU, KONFIRMASI, TERKONFIRMASI, DIPANGGIL, SEDANG_MAKAN, SELESAI, DIBATALKAN, DIBATALKAN_OTOMATIS, DILEWATI.
Transisi:
- MENUNGGU → KONFIRMASI (sistem, saat estimasi tunggu ≤ 10 menit)
- MENUNGGU atau KONFIRMASI → DIBATALKAN (pelanggan)
- KONFIRMASI → TERKONFIRMASI (pelanggan konfirmasi dalam 5 menit)
- KONFIRMASI → DIBATALKAN_OTOMATIS (sistem, 5 menit tanpa konfirmasi)
- TERKONFIRMASI → DIPANGGIL (staf)
- DIPANGGIL → SEDANG_MAKAN (staf: Sudah duduk)
- DIPANGGIL → DILEWATI (staf, hanya setelah tenggat kedatangan 15 menit lewat)
- SEDANG_MAKAN → SELESAI (staf)
Pelanggan tidak dapat membatalkan setelah TERKONFIRMASI. Angka menit (10, 5, 15) disimpan di tabel konfigurasi dan dapat dipercepat untuk demo.

## Aturan teknis
- Semua validasi status dan waktu dilakukan di server, bukan hanya di tampilan. Tampilan hanya menghitung sisa waktu dari timestamp tenggat dari server.
- Perubahan status harus tampil real-time tanpa refresh.
- Jangan commit rahasia (.env, key). Pakai .env.example.
- Jangan menambah library tanpa meminta izin dan menjelaskan alasannya.

## Warna status (konsisten di semua layar)
Menunggu #78909C · Konfirmasi #F5A623 · Terkonfirmasi #4A90D9 · Dipanggil #43A047 · Sedang Makan #26A69A · Dilewati #9E9E9E · Dibatalkan dan aksi destruktif #E53935. Warna aksen restoran mengikuti desain HiFi.

## Aturan kerja (wajib)
1. Kerjakan hanya story yang diminta di prompt. Jangan mengubah story lain.
2. Mulai dengan rencana singkat: daftar file yang akan dibuat atau diubah beserta alasannya. Bila sedang di mode Plan, jangan mengubah file.
3. Kerjakan SATU task per giliran, lalu berhenti dan tunggu aku mengetik "lanjut". Bila aku menulis "kerjakan semua", boleh berurutan tetapi tetap commit per task.
4. Buat branch git `story/<ID>-<slug>` sebelum memulai story baru. Commit per task dengan pesan `<ID>: <ringkasan singkat>`. Jangan merge atau push tanpa diminta.
5. Setelah tiap task, tulis: (a) ringkasan perubahan (file dibuat atau diubah beserta alasan), (b) cara uji manual langkah demi langkah, (c) "Catatan belajar" 3–5 poin tentang konsep baru dalam bahasa sederhana, (d) hal yang belum selesai atau berisiko.
6. Tambahkan entri ke docs/CHANGELOG.md (ID task, tanggal, file, ringkasan, cara uji) dan centang task di docs/PROGRESS.md.
7. Bila ada langkah manual yang tidak bisa dilakukan agen (membuat akun, mengisi key, mengatur dashboard), tulis langkahnya dengan jelas dan jangan menebak.
8. Bila ragu atau ada pilihan desain penting, tanya dulu.