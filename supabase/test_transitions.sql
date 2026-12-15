-- =============================================================================
-- Uji transisi status antrean (TS-03 task 5)
-- Diuji lewat SQL Editor Supabase Dashboard.
-- Pastikan anonymous sign-in sudah Enable di dashboard.
--
-- Prasyarat (jalankan sekali sebelum uji):
--   1. supabase/seed/reset-demo.sql  (membuat data nol + 8 menu + config)
--   2. anonymous sign-in di Supabase → Authentication → Sign In / Providers → Enable
--   3. (Opsional) Buat 1 akun staf di Auth untuk uji call_customer/seat_customer/etc.
--
-- Setiap blok uji memiliki header komentar dan output yang diharapkan.
-- Ganti <UID_A>, <UID_B> dengan user ID sesi anonim yang Anda dapatkan
-- dari output auth.signInAnonymously() atau dari table auth.users.
-- =============================================================================

-- =============================================================================
-- UJI 1: Alur utama legal (MENUNGGU → KONFIRMASI → TERKONFIRMASI → DIPANGGIL → SEDANG_MAKAN → SELESAI)
-- =============================================================================

-- 1A. Daftar antrean dari sesi A (anonim)
--    Hasil: nomor antrean, status MENUNGGU, total harga dari menu yang dipilih
SELECT '=== UJI 1A: Daftar antrean A ===';
SELECT * FROM public.join_queue(
  'salted',
  'Uji Legal A',
  2,
  '081234567890',
  'Test',
  '[{"menu_item_id": "'||(SELECT id FROM public.menu_items WHERE category='pastry' AND is_available=true LIMIT 1)||'", "qty": 2}]'::jsonb
) INTO STRICT entry_a; -- catat entry_a.queue_entry_id untuk blok berikutnya

-- 1B. Cek B tidak bisa melihat antrean A (RLS)
SELECT '=== UJI 1B: B lihat antrean A ===';
SELECT count(*) AS antrean_dit_by_B FROM public.queue_entries WHERE id = entry_a.id;
-- Harusnya 0 baris

-- 1C. Sessi A mengkonfirmasi kedatangannya (MENUNGGU → KONFIRMASI)
SELECT '=== UJI 1C: A konfirmasi ===';
SELECT * FROM public.confirm_arrival(entry_a.id);
-- Harusnya status jadi KONFIRMASI, confirm_deadline_at terisi 5 menit ke depan

-- 1D. Sessi A lihat antreannya sendiri
SELECT '=== UJI 1D: A lihat sendiri ===';
SELECT status, confirm_deadline_at FROM public.queue_entries WHERE id = entry_a.id;
-- Harusnya KONFIRMASI dengan deadline 5 menit dari sekarang

-- 1E. Sessi B lihat antrean A (harusnya masih 0 baris karena RLS)
SELECT '=== UJI 1E: B lihat antrean A ===';
SELECT count(*) AS masih_0 FROM public.queue_entries WHERE id = entry_a.id;
-- Harusnya 0 baris

-- 1F. Sessi staf memanggil pelanggan (TERKONFIRMASI → DIPANGGIL)
--    Jalankan di sesi staf (bukan anonim), atau gunakan user login staf
-- SELECT public.call_customer(entry_a.id);

-- 1G. Sessi staf menandai sudah duduk (DIPANGGIL → SEDANG_MAKAN)
-- SELECT public.seat_customer(entry_a.id);

-- 1H. Sessi staf selesai makan (SEDANG_MAKAN → SELESAI)
-- SELECT public.finish_customer(entry_a.id);

-- =============================================================================
-- UJI 2: Transisi ilegal (berbagai jalur)
-- =============================================================================

-- 2A. Pelanggan mencoba batal dari KONFIRMASI (harus DITOLAK)
--    Catatan: Blok ini hanya bisa dijalankan jika entry_a.status = KONFIRMASI
--    Jika belum KONFIRMASI, jalankan blok 1C terlebih dahulu.
SELECT '=== UJI 2A: A batalkan dari KONFIRMASI ===';
-- BEGIN
--   SELECT * FROM public.cancel_queue(entry_a.id);
--   RAISE NOTICE 'GAGAL: batal harus ditolak, tapi tidak terjadi error';
-- EXCEPTION WHEN sql_state_code('42501') THEN
--   RAISE NOTICE 'SUCCESS: batal dari KONFIRMASI ditolak dengan error 42501';
-- WHEN OTHERS THEN
--   RAISE NOTICE 'INFO: status saat ini adalah %, batalkan blok jika status bukan KONFIRMASI', entry_a.status;
-- END;
-- -- Catat hasilnya di pesan di atas.

-- 2B. Pelanggan mencoba konfirmasi dari status bukan MENUNGGU (harus DITOLAK)
--    Contoh: coba confirm_arrival dari status TERKONFIRMASI
SELECT '=== UJI 2B: Konfirmasi dari status bukan MENUNGGU===';
-- BEGIN
--   -- Sementara ubah status entry_a ke TERKONFIRMASI lewat SQL saja buat uji ini
--   UPDATE public.queue_entries SET status = 'TERKONFIRMASI' WHERE id = entry_a.id;
--   SELECT * FROM public.confirm_arrival(entry_a.id);
--   RAISE NOTICE 'GAGAL: harus ditolak, tapi tidak terjadi error';
-- EXCEPTION WHEN sql_state_code('42501') THEN
--   RAISE NOTICE 'SUCCESS: konfirmasi dari TERKONFIRMASI ditolak dengan error 42501';
-- WHEN OTHERS THEN
--   RAISE NOTICE 'INFO: terjadi error lain: %', SQLERRM;
-- END;
-- -- Kembalikan status ke MENUNGGU untuk uji selanjutnya:
-- UPDATE public.queue_entries SET status = 'MENUNGGU' WHERE id = entry_a.id;

-- 2C. Staf melewati pelanggan sebelum tenggat waktu (harus DITOLAK)
--    Catatan: Blok ini memerlukan arrive_deadline_at sudah dibuat (lebih cocok setelah 1F/1G/1H)
--    Jika belum ada arrive_deadline_at, lewati blok ini atau buat manual:
--   UPDATE public.queue_entries SET arrive_deadline_at = now() + interval '5 minutes' WHERE id = entry_a.id;
-- SELECT '=== UJI 2C: Staf skip sebelum tenggat ===';
-- BEGIN
--   SELECT * FROM public.skip_customer(entry_a.id);
--   RAISE NOTICE 'GAGAL: harus ditolak, tapi tidak terjadi error';
-- EXCEPTION WHEN sql_state_code('42501') THEN
--   RAISE NOTICE 'SUCCESS: skip sebelum tenggat ditolak dengan error 42501';
-- END;

-- 2D. Sesi B mengubah antrean A (harus DITOLAK)
SELECT '=== UJI 2D: B ubah antrean A ===';
UPDATE public.queue_entries SET name = 'Diretas' WHERE id = entry_a.id;
-- Harusnya 0 baris terupdate (RLS melarang)
GET DIAGNOSTICS uint_changed = ROW_COUNT;
RAISE NOTICE 'Baris terupdate: % (harus 0)', uint_changed;

-- 2E. Sesi B insert langsung ke queue_entries (harus DITOLAK)
SELECT '=== UJI 2E: B insert langsung ===';
INSERT INTO public.queue_entries (restaurant_id, queue_number, name, phone, party_size, owner_id, status)
VALUES ('a0000000-0000-4000-8000-000000000001', 999, 'Insert Jalan', '081234567891', 1, '<UID_B>', 'MENUNGGU');
-- Harusnya error 42501 (tidak ada policy INSERT untuk authenticated selain lewat RPC)
-- Jika error terlempar, catat SUCCESS. Jika tidak, baris ini akan tersisip — jangan risiko,
-- cek di blok 2F untuk membersihkan baris yang tersisip.

-- 2F. Bersihkan baris yang tersisip dari uji 2E (jika ada)
DELETE FROM public.queue_entries WHERE queue_number = 999 AND name = 'Insert Jalan';
-- BEGIN
--   DELETE FROM public.queue_entries WHERE queue_number = 999 AND name = 'Insert Jalan';
--   RAISE NOTICE 'Bersihkan baris dummy dari uji 2E';
-- END;

-- =============================================================================
-- UJI 3: Nomor antrean unik saat daftar bersamaan
-- =============================================================================

-- Catat: Jalankan dua daftar antrean dari sesi yang berbeda sekaligus.
-- Karena anonymous sign-in memakai JWT per perangkat, kedua sesi A & B
-- akan memiliki user_id berbeda, sehingga trigger counter akan bekerja.

-- Daftar antrean A
SELECT '=== UJI 3A: Daftar A ===';
SELECT * FROM public.join_queue(
  'salted',
  'Uji Uni A',
  2,
  '081234567890',
  null,
  '[]'::jsonb
) INTO STRICT entry_uni_a;

-- Daftar antrean B (sekaligus atau sesaat setelah A)
SELECT '=== UJI 3B: Daftar B ===';
SELECT * FROM public.join_queue(
  'salted',
  'Uji Uni B',
  2,
  '081234567891',
  null,
  '[]'::jsonb
) INTO STRICT entry_uni_b;

-- Cek keduanya punya nomor yang berbeda
SELECT '=== UJI 3C: Cek nomor unik ===';
SELECT 
  entry_uni_a.queue_number AS nomor_a,
  entry_uni_b.queue_number AS nomor_b,
  CASE WHEN entry_uni_a.queue_number != entry_uni_b.queue_number THEN 'BERBEDA' ELSE 'SAMA' END AS perbandingan,
  CASE WHEN entry_uni_a.queue_number IS DISTINCT FROM entry_uni_b.queue_number THEN 'UNIK' ELSE 'DUPLIKAT' END AS status_uniq;
-- Harusnya nomor_a != nomor_b dan status_uniq = 'UNIK'

-- =============================================================================
-- Selesai
-- =============================================================================

-- Jalankan ulang reset-demo.sql sebelum demo baru.
-- Semua uji di atas lolos = TS-03 selesai.
