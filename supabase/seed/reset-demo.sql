-- Reset data demo antré (TS-02 task 4).
-- Jalankan di Supabase Dashboard -> SQL Editor -> Run.
--
-- Yang dilakukan:
--   1. Hapus semua antrean + pesanan + penghitung nomor harian.
--   2. Kembalikan konfigurasi demo ke 45 / 6 / 10 / 5 / 15.
--   3. Kembalikan ketersediaan menu (hanya Almond Croissant yang habis).
--
-- Yang TIDAK dihapus: restoran, menu, dan akun staf.
-- Aman dijalankan berulang dan tidak bergantung pada file lain.
-- Untuk memulihkan nama/harga/deskripsi menu yang sempat diubah,
-- jalankan `supabase/seed/seed.sql` setelah reset ini.

-- `orders` dan `order_items` ikut terhapus lewat on delete cascade.
delete from public.queue_entries;
delete from public.queue_counters;

update public.app_config
set dine_in_minutes = 45,
    active_tables = 6,
    near_turn_minutes = 10,
    confirm_minutes = 5,
    arrive_minutes = 15
where restaurant_id = 'a0000000-0000-4000-8000-000000000001';

update public.menu_items
set is_available = (name <> 'Almond Croissant')
where restaurant_id = 'a0000000-0000-4000-8000-000000000001';

-- Ringkasan: semua hitungan antrean harus 0, menu tetap 8 dengan 1 habis.
select
  (select count(*) from public.queue_entries) as antrean_tersisa,
  (select count(*) from public.orders) as pesanan_tersisa,
  (select count(*) from public.order_items) as item_tersisa,
  (select count(*) from public.queue_counters) as counter_tersisa,
  (select count(*)
     from public.menu_items m
     join public.restaurants r on r.id = m.restaurant_id
    where r.slug = 'salted') as jumlah_menu,
  (select count(*)
     from public.menu_items m
     join public.restaurants r on r.id = m.restaurant_id
    where r.slug = 'salted' and not m.is_available) as menu_habis,
  (select c.dine_in_minutes from public.app_config c
     join public.restaurants r on r.id = c.restaurant_id
    where r.slug = 'salted') as dine_in_minutes;
