-- US-17: catat durasi makan otomatis dari seated_at sampai finished_at.
-- Jalankan di Supabase SQL Editor untuk database yang sudah memakai skema lama.
-- Aman dijalankan berulang.

alter table public.queue_entries
  add column if not exists dining_duration_seconds integer
  generated always as (
    case
      when seated_at is not null and finished_at is not null
        then greatest(0, floor(extract(epoch from (finished_at - seated_at))))::integer
      else null
    end
  ) stored;

comment on column public.queue_entries.dining_duration_seconds is
  'Durasi makan dalam detik = finished_at - seated_at; dihitung otomatis oleh database.';
