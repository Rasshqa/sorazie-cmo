-- 0006: Indexing database + fungsi ringkasan admin untuk pagination server-side
-- Menghindari full-table scan dan memuat ribuan baris sekaligus di /ziebazoka & /cek.
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

-- 1. Aktifkan pg_trgm untuk mempercepat pencarian nama (ilike '%...%')
create extension if not exists pg_trgm;

-- 2. Index pencarian & filter funrun_participants
create index if not exists funrun_full_name_trgm_idx
  on public.funrun_participants using gin (full_name gin_trgm_ops);

create index if not exists funrun_class_id_idx
  on public.funrun_participants (class_id);

create index if not exists funrun_medal_payment_idx
  on public.funrun_participants (medal, payment_status);

create index if not exists funrun_medical_idx
  on public.funrun_participants (bib_number)
  where has_medical_history = true;

create index if not exists funrun_unconfirmed_idx
  on public.funrun_participants (bib_number)
  where terms_confirmed_at is null;

-- 3. Index untuk tabel teams & matches
create index if not exists teams_comp_created_idx
  on public.teams (competition_id, created_at desc);

create index if not exists teams_status_idx
  on public.teams (status);

create index if not exists matches_comp_round_pos_idx
  on public.matches (competition_id, round, position);

-- 4. Ringkasan angka Fun Run di sisi Postgres (1 baris, tidak perlu tarik semua peserta)
create or replace function public.admin_funrun_summary()
returns table (
  total int,
  paid_medals int,
  paid_done int,
  tanpa_medals int,
  free_medals int,
  confirmed_count int,
  medical_count int
)
language sql
security definer
set search_path = public
stable
as $$
  select
    count(*)::int as total,
    count(*) filter (where medal = 'berbayar')::int as paid_medals,
    count(*) filter (where medal = 'berbayar' and payment_status = 'lunas')::int as paid_done,
    count(*) filter (where medal = 'tanpa')::int as tanpa_medals,
    count(*) filter (where medal = 'gratis')::int as free_medals,
    count(*) filter (where terms_confirmed_at is not null)::int as confirmed_count,
    count(*) filter (where has_medical_history = true)::int as medical_count
  from public.funrun_participants;
$$;

-- 5. Rekap per kelas di sisi Postgres (maksimal 50 baris)
create or replace function public.admin_class_recap()
returns table (
  class_id smallint,
  total int,
  paid_medals int,
  paid_done int,
  tanpa_medals int,
  confirmed int,
  medical_count int
)
language sql
security definer
set search_path = public
stable
as $$
  select
    class_id,
    count(*)::int as total,
    count(*) filter (where medal = 'berbayar')::int as paid_medals,
    count(*) filter (where medal = 'berbayar' and payment_status = 'lunas')::int as paid_done,
    count(*) filter (where medal = 'tanpa')::int as tanpa_medals,
    count(*) filter (where terms_confirmed_at is not null)::int as confirmed,
    count(*) filter (where has_medical_history = true)::int as medical_count
  from public.funrun_participants
  where class_id is not null
  group by class_id;
$$;

revoke all on function public.admin_funrun_summary() from public, anon, authenticated;
revoke all on function public.admin_class_recap() from public, anon, authenticated;
