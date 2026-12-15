-- Reset data demo antré (TS-02 task 4).
-- Jalankan di Supabase Dashboard -> SQL Editor -> Run.
--
-- Yang dilakukan:
--   1. Hapus semua antrean + pesanan + penghitung nomor harian.
--   2. Pulihkan restoran, menu, dan konfigurasi ke kondisi seed.
--
-- Yang TIDAK dihapus: akun staf (auth.users + staff_members).
-- Aman dijalankan berulang. Jalankan seed.sql minimal sekali lebih dulu
-- karena reset memakai fungsi public.seed_demo_data().
--
-- `orders` dan `order_items` ikut terhapus lewat on delete cascade.

delete from public.queue_entries;
delete from public.queue_counters;

select public.seed_demo_data();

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
