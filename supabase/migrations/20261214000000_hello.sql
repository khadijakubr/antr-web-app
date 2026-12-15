-- Tabel uji real-time untuk TS-01.
-- Jalankan seluruh file ini di Supabase Dashboard -> SQL Editor -> Run.

create table if not exists public.hello (
  id integer primary key,
  text text not null,
  updated_at timestamptz not null default now()
);

-- Satu baris data awal. Tidak menimpa teks yang sudah diubah.
insert into public.hello (id, text)
values (1, 'Halo dari Supabase')
on conflict (id) do nothing;

-- updated_at diisi server setiap kali baris diubah.
create or replace function public.set_hello_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists hello_set_updated_at on public.hello;

create trigger hello_set_updated_at
before update on public.hello
for each row
execute function public.set_hello_updated_at();

-- RLS: tabel ini hanya untuk uji, jadi anon boleh baca dan ubah baris id = 1.
alter table public.hello enable row level security;

drop policy if exists "hello_select_public" on public.hello;
create policy "hello_select_public"
on public.hello for select
to anon, authenticated
using (true);

drop policy if exists "hello_update_public" on public.hello;
create policy "hello_update_public"
on public.hello for update
to anon, authenticated
using (id = 1)
with check (id = 1);

-- Izin tabel untuk role API. RLS tetap membatasi baris yang boleh diakses.
grant usage on schema public to anon, authenticated;
grant select, update on table public.hello to anon, authenticated;

-- Masukkan tabel ke publication Realtime (aman dijalankan berulang).
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'hello'
  ) then
    alter publication supabase_realtime add table public.hello;
  end if;
end;
$$;
