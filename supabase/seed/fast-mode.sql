-- Mode demo cepat TS-04: percepat tenggat agar transisi otomatis terlihat dalam ~1–2 menit.
-- Jalankan di Supabase Dashboard -> SQL Editor -> Run.
-- Kembalikan nilai normal dengan menjalankan supabase/seed/reset-demo.sql
-- (config kembali ke 45 / 6 / 10 / 5 / 15), atau UPDATE manual di bawah.

update public.app_config
set near_turn_minutes = 2,   -- estimasi <= 2 menit langsung disebut ke giliran
    confirm_minutes = 1,     -- pelanggan punya 1 menit untuk konfirmasi
    arrive_minutes = 2       -- pelanggan punya 2 menit datang setelah dipanggil
where restaurant_id = 'a0000000-0000-4000-8000-000000000001';

-- Ringkasan hasil (harus 2 / 1 / 2).
select dine_in_minutes, active_tables, near_turn_minutes, confirm_minutes, arrive_minutes
from public.app_config
where restaurant_id = 'a0000000-0000-4000-8000-000000000001';
