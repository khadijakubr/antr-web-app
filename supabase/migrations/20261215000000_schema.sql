-- Skema inti antrean restoran (TS-02).
-- Jalankan seluruh file di Supabase Dashboard -> SQL Editor -> Run.
-- Aman dijalankan berulang: semua objek memakai if not exists / drop ... if exists.

-- ============================================================
-- 1. Enum status antrean
-- ============================================================

do $$
begin
  if not exists (
    select 1 from pg_type
    where typname = 'queue_status' and typnamespace = 'public'::regnamespace
  ) then
    create type public.queue_status as enum (
      'MENUNGGU',
      'KONFIRMASI',
      'TERKONFIRMASI',
      'DIPANGGIL',
      'SEDANG_MAKAN',
      'SELESAI',
      'DIBATALKAN',
      'DIBATALKAN_OTOMATIS',
      'DILEWATI'
    );
  end if;
end;
$$;

-- ============================================================
-- 2. Tabel
-- ============================================================

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.restaurants is 'Restoran yang punya antrean sendiri. MVP: satu baris salted.';

create table if not exists public.staff_members (
  id uuid primary key references auth.users (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  role text not null default 'staff' check (role in ('staff', 'manager')),
  created_at timestamptz not null default now()
);

comment on table public.staff_members is 'Akun staf: id = auth.users.id dari Supabase Auth (email + password).';

create table if not exists public.app_config (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  dine_in_minutes integer not null default 45 check (dine_in_minutes > 0),
  active_tables integer not null default 6 check (active_tables > 0),
  near_turn_minutes integer not null default 10 check (near_turn_minutes >= 0),
  confirm_minutes integer not null default 5 check (confirm_minutes > 0),
  arrive_minutes integer not null default 15 check (arrive_minutes > 0),
  updated_at timestamptz not null default now()
);

comment on table public.app_config is 'Angka menit & jumlah meja. Disimpan di DB agar bisa dipercepat saat demo tanpa deploy ulang.';

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  description text,
  price integer not null check (price >= 0),
  image_url text,
  category text not null check (category in ('pastry', 'dessert', 'minuman')),
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (restaurant_id, name)
);

comment on column public.menu_items.price is 'Rupiah utuh (integer), tanpa desimal.';

create table if not exists public.queue_entries (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  queue_number integer not null check (queue_number > 0),
  queue_date date not null default ((now() at time zone 'Asia/Jakarta')::date),
  name text not null check (length(btrim(name)) between 1 and 60),
  phone text not null check (phone ~ '^[0-9+() -]{8,20}$'),
  party_size integer not null check (party_size between 1 and 20),
  status public.queue_status not null default 'MENUNGGU',
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  confirm_deadline_at timestamptz,
  arrive_deadline_at timestamptz,
  called_at timestamptz,
  seated_at timestamptz,
  finished_at timestamptz,
  dining_duration_seconds integer generated always as (
    case
      when seated_at is not null and finished_at is not null
        then greatest(0, floor(extract(epoch from (finished_at - seated_at))))::integer
      else null
    end
  ) stored,
  end_reason text check (end_reason in ('dibatalkan_pelanggan', 'konfirmasi_lewat', 'dilewati', 'selesai')),
  unique (restaurant_id, queue_date, queue_number)
);

comment on table public.queue_entries is 'Antrean pelanggan. owner_id = auth.uid() dari sesi anonim pelanggan.';

create index if not exists queue_entries_active_idx
  on public.queue_entries (restaurant_id, queue_date, status);

create index if not exists queue_entries_owner_idx
  on public.queue_entries (owner_id, created_at desc);

-- Dipakai job terjadwal untuk membatalkan otomatis setelah tenggat konfirmasi.
create index if not exists queue_entries_confirm_deadline_idx
  on public.queue_entries (confirm_deadline_at)
  where status = 'KONFIRMASI';

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  queue_entry_id uuid not null unique references public.queue_entries (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  note text,
  total integer not null default 0 check (total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.orders is 'Satu pre-order per antrean. total dihitung server dari price_snapshot.';

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  menu_item_id uuid not null references public.menu_items (id) on delete restrict,
  qty integer not null check (qty between 1 and 30),
  note text,
  price_snapshot integer not null check (price_snapshot >= 0),
  unique (order_id, menu_item_id)
);

comment on column public.order_items.price_snapshot is 'Harga saat dipesan; disalin server dari menu_items agar riwayat tidak berubah saat harga naik.';

create index if not exists order_items_menu_idx on public.order_items (menu_item_id);

create table if not exists public.queue_counters (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  queue_date date not null,
  last_number integer not null default 0 check (last_number >= 0),
  primary key (restaurant_id, queue_date)
);

comment on table public.queue_counters is 'Penghitung nomor antrean harian. Hanya diakses lewat fungsi server.';

-- ============================================================
-- 3. Fungsi bantu
-- ============================================================

-- Staf = user login yang punya baris di staff_members untuk restoran itu.
-- security definer agar bisa membaca staff_members tanpa memicu RLS berulang.
create or replace function public.is_staff_of(p_restaurant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_members s
    where s.id = auth.uid()
      and s.restaurant_id = p_restaurant_id
  );
$$;

-- updated_at otomatis untuk tabel konfigurasi & pesanan.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_config_touch_updated_at on public.app_config;
create trigger app_config_touch_updated_at
before update on public.app_config
for each row
execute function public.touch_updated_at();

drop trigger if exists orders_touch_updated_at on public.orders;
create trigger orders_touch_updated_at
before update on public.orders
for each row
execute function public.touch_updated_at();

-- ============================================================
-- 4. Aturan transisi status (validasi di server)
-- ============================================================

create or replace function public.validate_queue_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_staff boolean := public.is_staff_of(old.restaurant_id);
  -- Tanpa JWT = job terjadwal / service role / SQL langsung.
  v_is_system boolean := auth.uid() is null;
  v_config public.app_config;
begin
  -- Identitas antrean tidak boleh diubah siapa pun.
  if (new.id, new.restaurant_id, new.queue_number, new.queue_date, new.owner_id, new.created_at)
     is distinct from
     (old.id, old.restaurant_id, old.queue_number, old.queue_date, old.owner_id, old.created_at) then
    raise exception 'Data identitas antrean tidak boleh diubah' using errcode = '42501';
  end if;

  -- Tenggat & jejak waktu hanya boleh diisi server, bukan dikirim dari browser.
  new.confirm_deadline_at := old.confirm_deadline_at;
  new.arrive_deadline_at := old.arrive_deadline_at;
  new.called_at := old.called_at;
  new.seated_at := old.seated_at;
  new.finished_at := old.finished_at;
  new.end_reason := old.end_reason;

  if old.status in ('SELESAI', 'DIBATALKAN', 'DIBATALKAN_OTOMATIS', 'DILEWATI') then
    raise exception 'Antrean sudah selesai dan tidak dapat diubah' using errcode = '42501';
  end if;

  if new.status = old.status then
    if not (v_is_staff or v_is_system) and old.status not in ('MENUNGGU', 'KONFIRMASI') then
      raise exception 'Antrean sudah diproses staf dan tidak dapat diubah';
    end if;
    return new;
  end if;

  select * into v_config
  from public.app_config
  where restaurant_id = old.restaurant_id;

  if v_config.restaurant_id is null then
    raise exception 'Konfigurasi restoran belum ada';
  end if;

  if not (
    case
      when v_is_staff then
        (old.status::text, new.status::text) in (
          ('TERKONFIRMASI', 'DIPANGGIL'),
          ('DIPANGGIL', 'SEDANG_MAKAN'),
          ('DIPANGGIL', 'DILEWATI'),
          ('SEDANG_MAKAN', 'SELESAI')
        )
      when v_is_system then
        (old.status::text, new.status::text) in (
          ('MENUNGGU', 'KONFIRMASI'),
          ('KONFIRMASI', 'DIBATALKAN_OTOMATIS')
        )
      else
        (old.status::text, new.status::text) in (
          ('MENUNGGU', 'DIBATALKAN'),
          ('KONFIRMASI', 'DIBATALKAN'),
          ('KONFIRMASI', 'TERKONFIRMASI')
        )
    end
  ) then
    raise exception 'Perubahan status % -> % tidak diizinkan', old.status, new.status
      using errcode = '42501';
  end if;

  -- Pelanggan hanya boleh konfirmasi selama tenggat 5 menit.
  if not v_is_staff and not v_is_system and new.status = 'TERKONFIRMASI' then
    if old.confirm_deadline_at is null or now() > old.confirm_deadline_at then
      raise exception 'Batas waktu konfirmasi sudah lewat';
    end if;
  end if;

  -- Staf hanya boleh melewati setelah tenggat kedatangan 15 menit.
  if v_is_staff and new.status = 'DILEWATI' then
    if old.arrive_deadline_at is null or now() < old.arrive_deadline_at then
      raise exception 'Belum melewati tenggat kedatangan';
    end if;
  end if;

  -- Isi tenggat dan jejak waktu dari server.
  if new.status = 'KONFIRMASI' then
    new.confirm_deadline_at := now() + make_interval(mins => v_config.confirm_minutes);
  elsif new.status = 'DIPANGGIL' then
    new.called_at := now();
    new.arrive_deadline_at := now() + make_interval(mins => v_config.arrive_minutes);
  elsif new.status = 'SEDANG_MAKAN' then
    new.seated_at := now();
  elsif new.status = 'SELESAI' then
    new.finished_at := now();
    new.end_reason := 'selesai';
  elsif new.status = 'DIBATALKAN' then
    new.end_reason := 'dibatalkan_pelanggan';
  elsif new.status = 'DIBATALKAN_OTOMATIS' then
    new.end_reason := 'konfirmasi_lewat';
  elsif new.status = 'DILEWATI' then
    new.end_reason := 'dilewati';
  end if;

  return new;
end;
$$;

drop trigger if exists queue_entries_validate_transition on public.queue_entries;
create trigger queue_entries_validate_transition
before update on public.queue_entries
for each row
execute function public.validate_queue_transition();

-- ============================================================
-- 5. Fungsi RPC untuk pelanggan
-- ============================================================

-- Daftar antrean + pre-order sekaligus. Nomor antrean, tenggat, dan harga
-- dihitung server; browser hanya mengirim nama, HP, jumlah orang, dan item.
create or replace function public.create_queue_entry(
  p_restaurant_slug text,
  p_name text,
  p_party_size integer,
  p_phone text,
  p_note text default null,
  p_items jsonb default '[]'::jsonb
)
returns public.queue_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_restaurant public.restaurants;
  v_date date := (now() at time zone 'Asia/Jakarta')::date;
  v_number integer;
  v_entry public.queue_entries;
  v_order_id uuid;
  v_item jsonb;
  v_menu public.menu_items;
  v_qty integer;
  v_total integer := 0;
begin
  if v_uid is null then
    raise exception 'Harus masuk sebagai pengunjung (anonymous sign-in)';
  end if;

  -- Satu pelanggan hanya boleh punya satu antrean aktif.
  if exists (
    select 1
    from public.queue_entries
    where owner_id = v_uid
      and status in ('MENUNGGU', 'KONFIRMASI', 'TERKONFIRMASI', 'DIPANGGIL', 'SEDANG_MAKAN')
  ) then
    raise exception 'Kamu masih punya antrean aktif' using errcode = '23505';
  end if;

  select * into v_restaurant
  from public.restaurants
  where slug = p_restaurant_slug and is_active;

  if v_restaurant.id is null then
    raise exception 'Restoran tidak ditemukan';
  end if;

  -- Naikkan penghitung harian secara atomik agar dua pendaftar bersamaan
  -- tidak mendapat nomor yang sama.
  insert into public.queue_counters (restaurant_id, queue_date, last_number)
  values (v_restaurant.id, v_date, 1)
  on conflict (restaurant_id, queue_date)
    do update set last_number = public.queue_counters.last_number + 1
  returning last_number into v_number;

  insert into public.queue_entries (restaurant_id, queue_number, queue_date, name, phone, party_size, owner_id)
  values (v_restaurant.id, v_number, v_date, btrim(p_name), btrim(p_phone), p_party_size, v_uid)
  returning * into v_entry;

  insert into public.orders (queue_entry_id, restaurant_id, note)
  values (v_entry.id, v_restaurant.id, nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_qty := coalesce((v_item ->> 'qty')::integer, 0);
    if v_qty < 1 or v_qty > 30 then
      raise exception 'Jumlah pesanan harus antara 1 dan 30';
    end if;

    select * into v_menu
    from public.menu_items
    where id = (v_item ->> 'menu_item_id')::uuid
      and restaurant_id = v_restaurant.id;

    if v_menu.id is null then
      raise exception 'Menu tidak ditemukan di restoran ini';
    end if;
    if not v_menu.is_available then
      raise exception 'Menu % sedang habis', v_menu.name;
    end if;

    insert into public.order_items (order_id, menu_item_id, qty, note, price_snapshot)
    values (
      v_order_id,
      v_menu.id,
      v_qty,
      nullif(btrim(coalesce(v_item ->> 'note', '')), ''),
      v_menu.price
    )
    on conflict (order_id, menu_item_id)
      do update set qty = public.order_items.qty + excluded.qty;

    v_total := v_total + (v_menu.price * v_qty);
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  return v_entry;
end;
$$;

-- Ganti seluruh isi pre-order. Hanya pemilik antrean, dan hanya selama
-- status MENUNGGU/KONFIRMASI (belum diproses staf).
create or replace function public.replace_order_items(
  p_queue_entry_id uuid,
  p_items jsonb,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
  v_order public.orders;
  v_item jsonb;
  v_menu public.menu_items;
  v_qty integer;
  v_total integer := 0;
begin
  if v_uid is null then
    raise exception 'Harus masuk sebagai pengunjung (anonymous sign-in)';
  end if;

  select * into v_entry from public.queue_entries where id = p_queue_entry_id;

  if v_entry.id is null or v_entry.owner_id <> v_uid then
    raise exception 'Antrean tidak ditemukan' using errcode = '42501';
  end if;

  if v_entry.status not in ('MENUNGGU', 'KONFIRMASI') then
    raise exception 'Pesanan sudah diproses staf dan tidak dapat diubah';
  end if;

  select * into v_order from public.orders where queue_entry_id = v_entry.id;

  if v_order.id is null then
    insert into public.orders (queue_entry_id, restaurant_id)
    values (v_entry.id, v_entry.restaurant_id)
    returning * into v_order;
  end if;

  delete from public.order_items where order_id = v_order.id;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_qty := coalesce((v_item ->> 'qty')::integer, 0);
    if v_qty < 1 or v_qty > 30 then
      raise exception 'Jumlah pesanan harus antara 1 dan 30';
    end if;

    select * into v_menu
    from public.menu_items
    where id = (v_item ->> 'menu_item_id')::uuid
      and restaurant_id = v_entry.restaurant_id;

    if v_menu.id is null then
      raise exception 'Menu tidak ditemukan di restoran ini';
    end if;
    if not v_menu.is_available then
      raise exception 'Menu % sedang habis', v_menu.name;
    end if;

    insert into public.order_items (order_id, menu_item_id, qty, note, price_snapshot)
    values (
      v_order.id,
      v_menu.id,
      v_qty,
      nullif(btrim(coalesce(v_item ->> 'note', '')), ''),
      v_menu.price
    )
    on conflict (order_id, menu_item_id)
      do update set qty = public.order_items.qty + excluded.qty;

    v_total := v_total + (v_menu.price * v_qty);
  end loop;

  update public.orders
  set note = nullif(btrim(coalesce(p_note, '')), ''),
      total = v_total
  where id = v_order.id;
end;
$$;

-- ============================================================
-- 6. Row Level Security
-- ============================================================

alter table public.restaurants enable row level security;
alter table public.staff_members enable row level security;
alter table public.app_config enable row level security;
alter table public.menu_items enable row level security;
alter table public.queue_entries enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.queue_counters enable row level security;

-- restaurants: semua orang boleh melihat restoran aktif; staf boleh mengelola.
drop policy if exists "restaurants_select_public" on public.restaurants;
create policy "restaurants_select_public"
on public.restaurants for select
to anon, authenticated
using (is_active);

drop policy if exists "restaurants_staff_all" on public.restaurants;
create policy "restaurants_staff_all"
on public.restaurants for all
to authenticated
using (public.is_staff_of(id))
with check (public.is_staff_of(id));

-- app_config: boleh dibaca semua orang (UI butuh angka estimasi); staf boleh ubah.
drop policy if exists "app_config_select_public" on public.app_config;
create policy "app_config_select_public"
on public.app_config for select
to anon, authenticated
using (true);

drop policy if exists "app_config_staff_all" on public.app_config;
create policy "app_config_staff_all"
on public.app_config for all
to authenticated
using (public.is_staff_of(restaurant_id))
with check (public.is_staff_of(restaurant_id));

-- menu_items: menu habis tetap terlihat (ditandai Habis); staf akses penuh.
drop policy if exists "menu_items_select_public" on public.menu_items;
create policy "menu_items_select_public"
on public.menu_items for select
to anon, authenticated
using (true);

drop policy if exists "menu_items_staff_all" on public.menu_items;
create policy "menu_items_staff_all"
on public.menu_items for all
to authenticated
using (public.is_staff_of(restaurant_id))
with check (public.is_staff_of(restaurant_id));

-- queue_entries: pelanggan hanya melihat & mengubah miliknya.
-- Tidak ada policy INSERT: pendaftaran wajib lewat create_queue_entry().
drop policy if exists "queue_entries_select_own" on public.queue_entries;
create policy "queue_entries_select_own"
on public.queue_entries for select
to authenticated
using (owner_id = auth.uid());

drop policy if exists "queue_entries_update_own" on public.queue_entries;
create policy "queue_entries_update_own"
on public.queue_entries for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "queue_entries_staff_all" on public.queue_entries;
create policy "queue_entries_staff_all"
on public.queue_entries for all
to authenticated
using (public.is_staff_of(restaurant_id))
with check (public.is_staff_of(restaurant_id));

-- orders: pelanggan hanya membaca miliknya; tulis lewat RPC.
drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own"
on public.orders for select
to authenticated
using (
  exists (
    select 1
    from public.queue_entries q
    where q.id = orders.queue_entry_id
      and q.owner_id = auth.uid()
  )
);

drop policy if exists "orders_staff_all" on public.orders;
create policy "orders_staff_all"
on public.orders for all
to authenticated
using (public.is_staff_of(restaurant_id))
with check (public.is_staff_of(restaurant_id));

-- order_items: sama seperti orders, lewat pemilik antrean.
drop policy if exists "order_items_select_own" on public.order_items;
create policy "order_items_select_own"
on public.order_items for select
to authenticated
using (
  exists (
    select 1
    from public.orders o
    join public.queue_entries q on q.id = o.queue_entry_id
    where o.id = order_items.order_id
      and q.owner_id = auth.uid()
  )
);

drop policy if exists "order_items_staff_all" on public.order_items;
create policy "order_items_staff_all"
on public.order_items for all
to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_items.order_id
      and public.is_staff_of(o.restaurant_id)
  )
)
with check (
  exists (
    select 1
    from public.orders o
    where o.id = order_items.order_id
      and public.is_staff_of(o.restaurant_id)
  )
);

-- staff_members: staf melihat dirinya dan rekan satu restoran.
drop policy if exists "staff_members_select_self" on public.staff_members;
create policy "staff_members_select_self"
on public.staff_members for select
to authenticated
using (id = auth.uid() or public.is_staff_of(restaurant_id));

-- queue_counters: tanpa policy. Hanya bisa diakses lewat fungsi security definer.

-- ============================================================
-- 7. Grant untuk role API
-- ============================================================

grant usage on schema public to anon, authenticated;

-- Katalog publik: cukup baca.
grant select on public.restaurants, public.menu_items, public.app_config to anon, authenticated;

-- Sisanya hanya untuk user login; RLS yang membatasi baris.
grant select, update on public.queue_entries to authenticated;
grant select on public.orders, public.order_items, public.staff_members to authenticated;
grant insert, update, delete on public.restaurants, public.menu_items, public.app_config to authenticated;
grant insert, update, delete on public.orders, public.order_items to authenticated;

grant execute on function public.is_staff_of(uuid) to anon, authenticated;
grant execute on function public.create_queue_entry(text, text, integer, text, text, jsonb) to authenticated;
grant execute on function public.replace_order_items(uuid, jsonb, text) to authenticated;

-- service_role (sb_secret_...) dipakai job sistem & skrip uji lokal.
-- Tanpa grant ini PostgREST menolak dengan 42501 permission denied.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ============================================================
-- 8. Realtime
-- ============================================================

do $$
declare
  t text;
begin
  foreach t in array array['queue_entries', 'menu_items', 'app_config', 'orders', 'order_items']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;

-- ============================================================
-- 9. Fungsi RPC: Aksi antrean (TS-03)
-- ============================================================

-- Daftar antrean baru. Nomor diambil atomik dari queue_counters.
-- Hanya boleh dipakai jika pelanggan belum punya antrean aktif.
create or replace function public.join_queue(
  p_restaurant_slug text,
  p_name text,
  p_party_size integer,
  p_phone text,
  p_note text default null,
  p_items jsonb default '[]'::jsonb
)
returns public.queue_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_restaurant public.restaurants;
  v_date date := (now() at time zone 'Asia/Jakarta')::date;
  v_number integer;
  v_entry public.queue_entries;
  v_order_id uuid;
  v_item jsonb;
  v_menu public.menu_items;
  v_qty integer;
  v_total integer := 0;
begin
  if v_uid is null then
    raise exception 'Harus masuk sebagai pengunjung (anonymous sign-in)';
  end if;

  -- Satu pelanggan hanya boleh punya satu antrean aktif.
  if exists (
    select 1
    from public.queue_entries
    where owner_id = v_uid
      and status in ('MENUNGGU', 'KONFIRMASI', 'TERKONFIRMASI', 'DIPANGGIL', 'SEDANG_MAKAN')
  ) then
    raise exception 'Kamu masih punya antrean aktif' using errcode = '23505';
  end if;

  select * into v_restaurant
  from public.restaurants
  where slug = p_restaurant_slug and is_active;

  if v_restaurant.id is null then
    raise exception 'Restoran tidak ditemukan';
  end if;

  insert into public.queue_counters (restaurant_id, queue_date, last_number)
  values (v_restaurant.id, v_date, 1)
  on conflict (restaurant_id, queue_date)
    do update set last_number = public.queue_counters.last_number + 1
  returning last_number into v_number;

  insert into public.queue_entries (restaurant_id, queue_number, queue_date, name, phone, party_size, owner_id)
  values (v_restaurant.id, v_number, v_date, btrim(p_name), btrim(p_phone), p_party_size, v_uid)
  returning * into v_entry;

  insert into public.orders (queue_entry_id, restaurant_id, note)
  values (v_entry.id, v_restaurant.id, nullif(btrim(coalesce(p_note, '')), ''))

  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_qty := coalesce((v_item ->> 'qty')::integer, 0);
    if v_qty < 1 or v_qty > 30 then
      raise exception 'Jumlah pesanan harus antara 1 dan 30';
    end if;

    select * into v_menu
    from public.menu_items
    where id = (v_item ->> 'menu_item_id')::uuid
      and restaurant_id = v_restaurant.id;

    if v_menu.id is null then
      raise exception 'Menu tidak ditemukan di restoran ini';
    end if;
    if not v_menu.is_available then
      raise exception 'Menu % sedang habis', v_menu.name;
    end if;

    insert into public.order_items (order_id, menu_item_id, qty, note, price_snapshot)
    values (
      v_order_id,
      v_menu.id,
      v_qty,
      nullif(btrim(coalesce(v_item ->> 'note', '')), ''),
      v_menu.price
    )
    on conflict (order_id, menu_item_id)
      do update set qty = public.order_items.qty + excluded.qty;

    v_total := v_total + (v_menu.price * v_qty);
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  return v_entry;
end;
$$;

-- Batalkan antrean. Hanya boleh jika status MENUNGGU atau KONFIRMASI.
create or replace function public.cancel_queue(p_queue_entry_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
begin
  if v_uid is null then
    raise exception 'Harus masuk sebagai pengunjung (anonymous sign-in)';
  end if;

  select * into v_entry
  from public.queue_entries
  where id = p_queue_entry_id;

  if v_entry.id is null then
    raise exception 'Antrean tidak ditemukan';
  end if;

  if v_entry.owner_id <> v_uid then
    raise exception 'Antrean bukan punya kamu' using errcode = '42501';
  end if;

  -- Pelanggan tidak boleh batal setelah TERKONFIRMASI.
  if v_entry.status in ('TERKONFIRMASI', 'DIPANGGIL', 'SEDANG_MAKAN', 'SELESAI', 'DIBATALKAN', 'DIBATALKAN_OTOMATIS', 'DILEWATI') then
    raise exception 'Tidak dapat membatalkan antrean saat status %', v_entry.status using errcode = '42501';
  end if;

  update public.queue_entries
  set status = 'DIBATALKAN', end_reason = 'dibatalkan_pelanggan'
  where id = p_queue_entry_id;

  return 'Antrean dibatalkan';
end;
$$;

-- Konfirmasi kedatangan pelanggan (KONFIRMASI → TERKONFIRMASI).
-- Hanya pemilik antrean, hanya dari KONFIRMASI, hanya sebelum confirm_deadline_at.
-- Transisi MENUNGGU → KONFIRMASI dilakukan sistem/job saat giliran mendekati.
create or replace function public.confirm_arrival(p_queue_entry_id uuid)
returns public.queue_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
begin
  if v_uid is null then
    raise exception 'Harus masuk sebagai pengunjung (anonymous sign-in)';
  end if;

  select * into v_entry
  from public.queue_entries
  where id = p_queue_entry_id;

  if v_entry.id is null or v_entry.owner_id <> v_uid then
    raise exception 'Antrean tidak ditemukan atau bukan milik kamu' using errcode = '42501';
  end if;

  -- Hanya boleh konfirmasi dari status KONFIRMASI.
  if v_entry.status <> 'KONFIRMASI' then
    raise exception 'Bisa dikonfirmasi hanya dari status KONFIRMASI, bukan %', v_entry.status using errcode = '42501';
  end if;

  if v_entry.confirm_deadline_at is null or now() > v_entry.confirm_deadline_at then
    raise exception 'Batas waktu konfirmasi sudah lewat' using errcode = '42501';
  end if;

  update public.queue_entries
  set status = 'TERKONFIRMASI'
  where id = p_queue_entry_id
  returning * into v_entry;

  return v_entry;
end;
$$;

-- Staf memanggil pelanggan (TERKONFIRMASI → DIPANGGIL).
create or replace function public.call_customer(p_queue_entry_id uuid)
returns public.queue_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
  v_config public.app_config;
  v_is_staff boolean;
begin
  if v_uid is null then
    raise exception 'Harus login sebagai staf';
  end if;

  select * into v_entry
  from public.queue_entries
  where id = p_queue_entry_id;

  if v_entry.id is null then
    raise exception 'Antrean tidak ditemukan';
  end if;

  v_is_staff := public.is_staff_of(v_entry.restaurant_id);
  if not v_is_staff then
    raise exception 'Anda bukan staf restoran ini' using errcode = '42501';
  end if;

  -- Hanya boleh panggil dari TERKONFIRMASI
  if v_entry.status <> 'TERKONFIRMASI' then
    raise exception 'Bisa dipanggil hanya dari status TERKONFIRMASI, bukan %', v_entry.status using errcode = '42501';
  end if;

  select * into v_config
  from public.app_config
  where restaurant_id = v_entry.restaurant_id;

  update public.queue_entries
  set status = 'DIPANGGIL',
      called_at = now(),
      arrive_deadline_at = now() + make_interval(mins => v_config.arrive_minutes)
  where id = p_queue_entry_id
  returning * into v_entry;

  return v_entry;
end;
$$;

-- Staf menandai pelanggan sudah duduk (DIPANGGIL → SEDANG_MAKAN).
create or replace function public.seat_customer(p_queue_entry_id uuid)
returns public.queue_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
  v_config public.app_config;
  v_is_staff boolean;
begin
  if v_uid is null then
    raise exception 'Harus login sebagai staf';
  end if;

  select * into v_entry
  from public.queue_entries
  where id = p_queue_entry_id;

  if v_entry.id is null then
    raise exception 'Antrean tidak ditemukan';
  end if;

  v_is_staff := public.is_staff_of(v_entry.restaurant_id);
  if not v_is_staff then
    raise exception 'Anda bukan staf restoran ini' using errcode = '42501';
  end if;

  -- Hanya boleh dari DIPANGGIL
  if v_entry.status <> 'DIPANGGIL' then
    raise exception 'Bisa duduk hanya dari status DIPANGGIL, bukan %', v_entry.status using errcode = '42501';
  end if;

  select * into v_config
  from public.app_config
  where restaurant_id = v_entry.restaurant_id;

  update public.queue_entries
  set status = 'SEDANG_MAKAN',
      seated_at = now()
  where id = p_queue_entry_id
  returning * into v_entry;

  return v_entry;
end;
$$;

-- Staf melewati pelanggan (DIPANGGIL → DILEWATI).
-- Hanya boleh jika sekarang >= arrive_deadline_at.
create or replace function public.skip_customer(p_queue_entry_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
  v_config public.app_config;
  v_is_staff boolean;
begin
  if v_uid is null then
    raise exception 'Harus login sebagai staf';
  end if;

  select * into v_entry
  from public.queue_entries
  where id = p_queue_entry_id;

  if v_entry.id is null then
    raise exception 'Antrean tidak ditemukan';
  end if;

  v_is_staff := public.is_staff_of(v_entry.restaurant_id);
  if not v_is_staff then
    raise exception 'Anda bukan staf restoran ini' using errcode = '42501';
  end if;

  -- Hanya boleh dari DIPANGGIL
  if v_entry.status <> 'DIPANGGIL' then
    raise exception 'Bisa dilewati hanya dari status DIPANGGIL, bukan %', v_entry.status using errcode = '42501';
  end if;

  select * into v_config
  from public.app_config
  where restaurant_id = v_entry.restaurant_id;

  -- Hanya boleh jika arrive_deadline_at sudah lewat
  if v_entry.arrive_deadline_at is null or now() < v_entry.arrive_deadline_at then
    raise exception 'Belum melewati tenggat kedatangan';
  end if;

  update public.queue_entries
  set status = 'DILEWATI',
      end_reason = 'dilewati'
  where id = p_queue_entry_id;

  return 'Pelanggan dilewati';
end;
$$;

-- Staf menandai pelanggan selesai makan (SEDANG_MAKAN → SELESAI).
create or replace function public.finish_customer(p_queue_entry_id uuid)
returns public.queue_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
  v_config public.app_config;
  v_is_staff boolean;
begin
  if v_uid is null then
    raise exception 'Harus login sebagai staf';
  end if;

  select * into v_entry
  from public.queue_entries
  where id = p_queue_entry_id;

  if v_entry.id is null then
    raise exception 'Antrean tidak ditemukan';
  end if;

  v_is_staff := public.is_staff_of(v_entry.restaurant_id);
  if not v_is_staff then
    raise exception 'Anda bukan staf restoran ini' using errcode = '42501';
  end if;

  -- Hanya boleh dari SEDANG_MAKAN
  if v_entry.status <> 'SEDANG_MAKAN' then
    raise exception 'Bisa selesai hanya dari status SEDANG_MAKAN, bukan %', v_entry.status using errcode = '42501';
  end if;

  select * into v_config
  from public.app_config
  where restaurant_id = v_entry.restaurant_id;

  update public.queue_entries
  set status = 'SELESAI',
      finished_at = now(),
      end_reason = 'selesai'
  where id = p_queue_entry_id
  returning * into v_entry;

  return v_entry;
end;
$$;

-- Izin eksekusi RPC TS-03. Pelanggan & staf sama-sama role authenticated;
-- anon tanpa sesi tidak boleh memanggil. Otorisasi per fungsi tetap dicek di dalam fungsi + RLS + trigger.
revoke execute on function public.join_queue(text, text, integer, text, text, jsonb) from public, anon;
revoke execute on function public.cancel_queue(uuid) from public, anon;
revoke execute on function public.confirm_arrival(uuid) from public, anon;
revoke execute on function public.call_customer(uuid) from public, anon;
revoke execute on function public.seat_customer(uuid) from public, anon;
revoke execute on function public.skip_customer(uuid) from public, anon;
revoke execute on function public.finish_customer(uuid) from public, anon;

grant execute on function public.join_queue(text, text, integer, text, text, jsonb) to authenticated;
grant execute on function public.cancel_queue(uuid) to authenticated;
grant execute on function public.confirm_arrival(uuid) to authenticated;
grant execute on function public.call_customer(uuid) to authenticated;
grant execute on function public.seat_customer(uuid) to authenticated;
grant execute on function public.skip_customer(uuid) to authenticated;
grant execute on function public.finish_customer(uuid) to authenticated;
grant execute on function public.join_queue(text, text, integer, text, text, jsonb) to service_role;
grant execute on function public.cancel_queue(uuid) to service_role;
grant execute on function public.confirm_arrival(uuid) to service_role;
grant execute on function public.call_customer(uuid) to service_role;
grant execute on function public.seat_customer(uuid) to service_role;
grant execute on function public.skip_customer(uuid) to service_role;
grant execute on function public.finish_customer(uuid) to service_role;


-- ============================================================
-- 10. Posisi, estimasi, dan job penjadwal (TS-04)
-- ============================================================

-- Posisi & estimasi satu antrean.
-- Hanya pemilik antrean, staf restorannya, atau service_role (job/uji lokal).
-- groups_in_front = antrean aktif (MENUNGGU/KONFIRMASI/TERKONFIRMASI/DIPANGGIL)
-- yang dibuat lebih dulu pada tanggal yang sama.
-- estimate = ceil(groups_in_front / active_tables) * dine_in_minutes, dengan
-- integer arithmetic; 0 bila tidak ada grup di depan atau antrean sudah lewat.
create or replace function public.get_queue_info(p_entry_id uuid)
returns table (
  entry_id uuid,
  status public.queue_status,
  queue_number integer,
  display_number text,
  groups_in_front integer,
  position_number integer,
  estimate_minutes integer,
  active_tables integer,
  dine_in_minutes integer,
  confirm_deadline_at timestamptz,
  arrive_deadline_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.queue_entries;
  v_config public.app_config;
  v_in_front integer := 0;
  v_position integer := 0;
  v_estimate integer := 0;
begin
  select * into v_entry
  from public.queue_entries
  where id = p_entry_id;

  if v_entry.id is null then
    raise exception 'Antrean tidak ditemukan' using errcode = '42501';
  end if;

  if not (
    auth.role() = 'service_role'
    or (v_uid is not null and (v_uid = v_entry.owner_id or public.is_staff_of(v_entry.restaurant_id)))
  ) then
    raise exception 'Antrean bukan milik kamu' using errcode = '42501';
  end if;

  select * into v_config
  from public.app_config
  where restaurant_id = v_entry.restaurant_id;

  if v_config.restaurant_id is null then
    raise exception 'Konfigurasi restoran belum ada';
  end if;

  select count(*) into v_in_front
  from public.queue_entries a
  where a.restaurant_id = v_entry.restaurant_id
    and a.queue_date = v_entry.queue_date
    and a.status in ('MENUNGGU', 'KONFIRMASI', 'TERKONFIRMASI', 'DIPANGGIL')
    and (a.created_at, a.queue_number) < (v_entry.created_at, v_entry.queue_number);

  if v_entry.status in ('MENUNGGU', 'KONFIRMASI', 'TERKONFIRMASI', 'DIPANGGIL') then
    v_position := v_in_front + 1;
    if v_in_front > 0 then
      v_estimate := ((v_in_front + v_config.active_tables - 1) / v_config.active_tables) * v_config.dine_in_minutes;
    end if;
  end if;

  return query
  select
    v_entry.id,
    v_entry.status,
    v_entry.queue_number,
    'A-' || (100 + v_entry.queue_number),
    v_in_front,
    v_position,
    v_estimate,
    v_config.active_tables,
    v_config.dine_in_minutes,
    v_entry.confirm_deadline_at,
    v_entry.arrive_deadline_at;
end;
$$;

-- Ringkasan landing untuk restoran MVP (salted): total antrean aktif hari ini
-- dan estimasi tunggu bagi pendaftar baru (semua antrean aktif ada di depannya).
create or replace function public.get_queue_summary()
returns table (
  restaurant_id uuid,
  total_active integer,
  total_menunggu integer,
  total_konfirmasi integer,
  estimate_minutes integer,
  active_tables integer,
  dine_in_minutes integer,
  near_turn_minutes integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_restaurant public.restaurants;
  v_config public.app_config;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_active integer := 0;
  v_menunggu integer := 0;
  v_konfirmasi integer := 0;
  v_estimate integer := 0;
begin
  select * into v_restaurant
  from public.restaurants
  where slug = 'salted' and is_active;

  if v_restaurant.id is null then
    select * into v_restaurant
    from public.restaurants
    where is_active
    order by created_at
    limit 1;
  end if;

  if v_restaurant.id is null then
    return query select null::uuid, 0, 0, 0, 0, 0, 0, 0;
    return;
  end if;

  select * into v_config
  from public.app_config c
  where c.restaurant_id = v_restaurant.id;

  if v_config.restaurant_id is null then
    v_config.active_tables := 6;
    v_config.dine_in_minutes := 45;
    v_config.near_turn_minutes := 10;
  end if;

  select count(*) into v_active
  from public.queue_entries q
  where q.restaurant_id = v_restaurant.id
    and q.queue_date = v_today
    and q.status in ('MENUNGGU', 'KONFIRMASI', 'TERKONFIRMASI', 'DIPANGGIL');

  select count(*) into v_menunggu
  from public.queue_entries q
  where q.restaurant_id = v_restaurant.id
    and q.queue_date = v_today
    and q.status = 'MENUNGGU';

  select count(*) into v_konfirmasi
  from public.queue_entries q
  where q.restaurant_id = v_restaurant.id
    and q.queue_date = v_today
    and q.status = 'KONFIRMASI';

  if v_active > 0 then
    v_estimate := ((v_active + v_config.active_tables - 1) / v_config.active_tables) * v_config.dine_in_minutes;
  end if;

  return query
  select
    v_restaurant.id,
    v_active,
    v_menunggu,
    v_konfirmasi,
    v_estimate,
    v_config.active_tables,
    v_config.dine_in_minutes,
    v_config.near_turn_minutes;
end;
$$;

-- Job 1: tandai giliran mendekati.
-- MENUNGGU -> KONFIRMASI hanya bila estimasi <= near_turn_minutes.
-- Trigger mengisi confirm_deadline_at (konteks job tanpa JWT = sistem).
create or replace function public.job_mark_near_turn()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
begin
  with ranked as (
    select
      q.id,
      c.active_tables,
      c.dine_in_minutes,
      c.near_turn_minutes,
      (
        select count(*)
        from public.queue_entries a
        where a.restaurant_id = q.restaurant_id
          and a.queue_date = q.queue_date
          and a.status in ('MENUNGGU', 'KONFIRMASI', 'TERKONFIRMASI', 'DIPANGGIL')
          and (a.created_at, a.queue_number) < (q.created_at, q.queue_number)
      ) as in_front
    from public.queue_entries q
    join public.app_config c on c.restaurant_id = q.restaurant_id
    where q.status = 'MENUNGGU'
  ),
  eligible as (
    select id
    from ranked
    where (
      case
        when in_front = 0 then 0
        else ((in_front + active_tables - 1) / active_tables) * dine_in_minutes
      end
    ) <= near_turn_minutes
  )
  update public.queue_entries q
  set status = 'KONFIRMASI'
  from eligible e
  where q.id = e.id;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Job 2: batalkan otomatis bila tenggat konfirmasi lewat.
create or replace function public.job_cancel_expired()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
begin
  update public.queue_entries
  set status = 'DIBATALKAN_OTOMATIS'
  where status = 'KONFIRMASI'
    and confirm_deadline_at is not null
    and confirm_deadline_at < now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Izin eksekusi TS-04.
revoke execute on function public.get_queue_info(uuid) from public, anon;
grant execute on function public.get_queue_info(uuid) to authenticated;
grant execute on function public.get_queue_info(uuid) to service_role;

revoke execute on function public.get_queue_summary() from public;
grant execute on function public.get_queue_summary() to anon, authenticated, service_role;

revoke execute on function public.job_mark_near_turn() from public, anon, authenticated;
revoke execute on function public.job_cancel_expired() from public, anon, authenticated;
grant execute on function public.job_mark_near_turn() to service_role;
grant execute on function public.job_cancel_expired() to service_role;

-- Jadwalkan kedua job tiap 60 detik bila pg_cron tersedia.
-- Dibungkus exception agar migrasi tidak gagal total di project yang
-- ekstensinya belum diaktifkan; fungsi job tetap bisa dipanggil manual:
--   select public.job_mark_near_turn();
--   select public.job_cancel_expired();
do $do$
begin
  create extension if not exists pg_cron;

  perform cron.schedule(
    'antre_mark_near_turn',
    '* * * * *',
    $job$select public.job_mark_near_turn();$job$
  );

  perform cron.schedule(
    'antre_cancel_expired',
    '* * * * *',
    $job$select public.job_cancel_expired();$job$
  );
exception when others then
  raise notice 'pg_cron belum aktif: % (%) — aktifkan ekstensi pg_cron lalu jalankan ulang blok jadwal.', sqlstate, sqlerrm;
end
$do$;
