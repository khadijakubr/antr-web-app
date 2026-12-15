-- Data demo antré: restoran Salted, 8 menu, dan konfigurasi awal (TS-02).
-- Jalankan di Supabase Dashboard -> SQL Editor -> Run.
--
-- File ini membuat fungsi public.seed_demo_data() lalu menjalankannya.
-- reset-demo.sql memanggil fungsi yang sama, jadi data demo hanya ditulis di sini.
-- Aman dijalankan berulang: id tetap + on conflict do update.

create or replace function public.seed_demo_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- ----------------------------------------------------------
  -- 1. Restoran Salted
  --    id tetap dipakai reset & seed staf, jangan diganti.
  -- ----------------------------------------------------------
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

  -- ----------------------------------------------------------
  -- 2. Konfigurasi waktu & meja
  --    Dipakai layar pelanggan (estimasi) dan staf (tenggat).
  -- ----------------------------------------------------------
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
    10, -- MENUNGGU -> KONFIRMASI saat sisa tunggu <= 10 menit
    5,  -- batas pelanggan menekan konfirmasi
    15  -- batas datang setelah dipanggil sebelum boleh dilewati
  )
  on conflict (restaurant_id) do update
  set dine_in_minutes = excluded.dine_in_minutes,
      active_tables = excluded.active_tables,
      near_turn_minutes = excluded.near_turn_minutes,
      confirm_minutes = excluded.confirm_minutes,
      arrive_minutes = excluded.arrive_minutes;

  -- ----------------------------------------------------------
  -- 3. Menu (8 item, 1 habis)
  --    price = rupiah utuh. image_url menyusul saat desain HiFi.
  -- ----------------------------------------------------------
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
end;
$$;

-- Fungsi hanya untuk SQL Editor/pemilik project, bukan lewat API.
revoke all on function public.seed_demo_data() from public, anon, authenticated;

select public.seed_demo_data();

-- ----------------------------------------------------------
-- Ringkasan hasil (muncul sebagai tabel di SQL Editor)
-- ----------------------------------------------------------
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

-- ----------------------------------------------------------
-- Akun staf demo (tidak bisa dibuat lewat SQL biasa)
--
--   1. Authentication -> Users -> Add user
--      email: staf@salted.test   password: (minimal 6 karakter)
--      centang "Auto Confirm User"
--   2. Salin UID user, lalu jalankan:
--
--      insert into public.staff_members (id, restaurant_id, name, role)
--      values (
--        '<UID-DARI-AUTH-USERS>',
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
-- ----------------------------------------------------------
