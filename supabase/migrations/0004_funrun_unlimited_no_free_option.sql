-- 0004:
-- 1) Fun Run tanpa batas kuota & tanpa opsi medali gratis di website
--    (jatah 4 medali gratis per kelas tetap diberikan panitia langsung ke Wali Kelas).
-- 2) Tambah kolom 4 syarat & ketentuan Fun Run 5km (siap 5km, pace 9/km, riwayat penyakit, jadwal 06.00/06.15).
-- 3) Aman dijalankan saat sudah ada peserta terdaftar (data & nomor dada lama tetap utuh).
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

-- Hapus kunci 1 jabatan per kelas agar tidak memblokir pendaftaran baru
drop index if exists public.funrun_core_role_per_class;

-- Tambah kolom konfirmasi syarat & riwayat penyakit pada funrun_participants
alter table public.funrun_participants
  add column if not exists ready_5km boolean not null default false,
  add column if not exists ready_pace9 boolean not null default false,
  add column if not exists has_medical_history boolean not null default false,
  add column if not exists medical_history_note text,
  add column if not exists ready_schedule boolean not null default false,
  add column if not exists terms_confirmed_at timestamptz;

-- Hapus overload lama register_funrun (4 argumen) sebelum membuat versi baru
drop function if exists public.register_funrun(text, text, smallint, boolean);

-- Perbarui register_funrun: tanpa batas kuota, tanpa otomatis medali gratis, simpan 4 syarat
create or replace function public.register_funrun(
  p_full_name text,
  p_status text,
  p_class_id smallint,
  p_want_medal boolean,
  p_ready_5km boolean default true,
  p_ready_pace9 boolean default true,
  p_has_medical_history boolean default false,
  p_medical_history_note text default null,
  p_ready_schedule boolean default true
) returns table (code text, bib_number smallint, medal text, payment_status text)
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.settings;
  v_bib smallint;
  v_medal text;
  v_pay text;
  v_total_count int;
  v_note text;
  v_name text := btrim(regexp_replace(p_full_name, '\s+', ' ', 'g'));
begin
  perform pg_advisory_xact_lock(hashtext('funrun_register'));

  select * into s from public.settings where id;
  if not s.funrun_open then
    raise exception 'FUNRUN_CLOSED';
  end if;

  if not (p_ready_5km and p_ready_pace9 and p_ready_schedule) then
    raise exception 'TERMS_REQUIRED';
  end if;

  if p_status in ('guru_mapel', 'tu') then
    p_class_id := null;
  end if;

  if p_want_medal then
    v_medal := 'berbayar';
    v_pay := 'menunggu';
  else
    v_medal := 'tanpa';
    v_pay := 'tidak_perlu';
  end if;

  if p_has_medical_history then
    v_note := nullif(btrim(coalesce(p_medical_history_note, '')), '');
  else
    v_note := null;
  end if;

  select count(*)::int into v_total_count from public.funrun_participants;

  -- Pilih nomor dada acak yang belum terpakai, otomatis melebar tanpa batas kuota
  select n::smallint into v_bib
  from generate_series(1, greatest(500, v_total_count + 200)) n
  where not exists (select 1 from public.funrun_participants f where f.bib_number = n)
  order by random()
  limit 1;

  return query
  insert into public.funrun_participants as f (
    bib_number,
    full_name,
    status,
    class_id,
    medal,
    payment_status,
    ready_5km,
    ready_pace9,
    has_medical_history,
    medical_history_note,
    ready_schedule,
    terms_confirmed_at
  )
  values (
    v_bib,
    v_name,
    p_status,
    p_class_id,
    v_medal,
    v_pay,
    p_ready_5km,
    p_ready_pace9,
    p_has_medical_history,
    v_note,
    p_ready_schedule,
    now()
  )
  returning f.code, f.bib_number, f.medal, f.payment_status;
end;
$$;

revoke all on function public.register_funrun from public, anon, authenticated;
