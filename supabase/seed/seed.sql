-- Data demo antré: restoran Salted, 8 menu, dan konfigurasi awal (TS-02 task 3).
-- Jalankan di Supabase Dashboard -> SQL Editor -> Run.
-- Aman dijalankan berulang: semua baris memakai id tetap + on conflict do update.
-- Tidak menghapus antrean/pesanan yang sudah ada.
-- Untuk mengosongkan antrean/pesanan, jalankan `supabase/seed/reset-demo.sql`.

-- ============================================================
-- 1. Restoran Salted
-- ============================================================

-- id tetap dipakai reset & seed staf, jangan diganti sembarangan.
insert into public.restaurants (id, slug, name, address, is_active)
values (
  'a0000000-0000-4000-8000-000000000001',
  'salted',
  'Salted',
  'Alamat demo — ganti dengan alamat asli',
  true
)
on conflict (id) do update
set slug = excluded.slug,
    name = excluded.name,
    address = excluded.address,
    is_active = excluded.is_active;

-- ============================================================
-- 2. Konfigurasi waktu & meja
--    Dipakai layar pelanggan (estimasi tunggu) dan staf (tenggat).
-- ============================================================

insert into public.app_config (
  restaurant_id,
  dine_in_minutes,
  active_tables,
  near_turn_minutes,
  confirm_minutes,
  arrive_minutes
)
values (
  'a0000000-0000-4000-8000-000000000001',
  45, -- lama makan per meja
  6,  -- meja aktif -> dasar estimasi tunggu
  10, -- status MENUNGGU naik ke KONFIRMASI saat sisa tunggu <= 10 menit
  5,  -- batas pelanggan menekan konfirmasi
  15  -- batas datang setelah dipanggil sebelum boleh dilewati
)
on conflict (restaurant_id) do update
set dine_in_minutes = excluded.dine_in_minutes,
    active_tables = excluded.active_tables,
    near_turn_minutes = excluded.near_turn_minutes,
    confirm_minutes = excluded.confirm_minutes,
    arrive_minutes = excluded.arrive_minutes;

-- ============================================================
-- 3. Menu (8 item, 1 habis)
--    price = rupiah utuh. image_url menyusul saat desain HiFi.
-- ============================================================

insert into public.menu_items (
  id, restaurant_id, name, description, price, image_url, category, is_available, sort_order
)
values
  (
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    'Kouign-Amann',
    'Pastri berlapis mentega dengan pinggir gula karamel renyah.',
    45000, null, 'pastry', true, 1
  ),
  (
    'b0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000001',
    'Chocolate Soufflé',
    'Soufflé cokelat hangat, disajikan dengan saus vanila.',
    65000, null, 'dessert', true, 2
  ),
  (
    'b0000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000001',
    'Butter Croissant',
    'Croissant klasik dengan mentega Prancis.',
    32000, null, 'pastry', true, 3
  ),
  (
    'b0000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000001',
    'Almond Croissant',
    'Croissant isi krim almond dan taburan almond panggang.',
    38000, null, 'pastry', false, 4
  ),
  (
    'b0000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000001',
    'Pain au Chocolat',
    'Pastri berlapis dengan dua batang cokelat hitam.',
    36000, null, 'pastry', true, 5
  ),
  (
    'b0000000-0000-4000-8000-000000000006',
    'a0000000-0000-4000-8000-000000000001',
    'Cinnamon Roll',
    'Roti gulung kayu manis dengan lapisan krim keju.',
    35000, null, 'pastry', true, 6
  ),
  (
    'b0000000-0000-4000-8000-000000000007',
    'a0000000-0000-4000-8000-000000000001',
    'Iced Americano',
    'Espresso dingin dengan es dan air.',
    28000, null, 'minuman', true, 7
  ),
  (
    'b0000000-0000-4000-8000-000000000008',
    'a0000000-0000-4000-8000-000000000001',
    'Chocolate Danish',
    'Danish berlapis dengan isian cokelat pekat.',
    40000, null, 'pastry', true, 8
  )
on conflict (id) do update
set restaurant_id = excluded.restaurant_id,
    name = excluded.name,
    description = excluded.description,
    price = excluded.price,
    image_url = excluded.image_url,
    category = excluded.category,
    is_available = excluded.is_available,
    sort_order = excluded.sort_order;

-- ============================================================
-- 4. Ringkasan hasil seed (muncul sebagai tabel hasil query)
-- ============================================================

select
  r.name as restoran,
  r.slug,
  (select count(*) from public.menu_items m where m.restaurant_id = r.id) as jumlah_menu,
  (select count(*) from public.menu_items m where m.restaurant_id = r.id and not m.is_available) as menu_habis,
  c.dine_in_minutes,
  c.active_tables,
  c.near_turn_minutes,
  c.confirm_minutes,
  c.arrive_minutes
from public.restaurants r
join public.app_config c on c.restaurant_id = r.id
where r.slug = 'salted';

-- ============================================================
-- 5. Akun staf demo (tidak bisa dibuat lewat SQL biasa)
--
-- Akun staf butuh email + password yang disimpan Supabase Auth, jadi dibuat manual:
--   1. Authentication -> Users -> Add user
--      email: staf@salted.test   password: (minimal 6 karakter, catat sendiri)
--      centang "Auto Confirm User"
--   2. Salin UID user tersebut, lalu jalankan:
--
--      insert into public.staff_members (id, restaurant_id, name, role)
--      values (
--        'd7d8c28e-b737-4210-8a53-2e42bb3eb11b',
--        'a0000000-0000-4000-8000-000000000001',
--        'Staf Demo',
--        'staff'
--      )
--      on conflict (id) do update
--      set restaurant_id = excluded.restaurant_id,
--          name = excluded.name,
--          role = excluded.role;
--
--   3. Cek UID: select id, email from auth.users;
-- ============================================================
