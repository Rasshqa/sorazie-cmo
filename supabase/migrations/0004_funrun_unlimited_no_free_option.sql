-- 0004: Fun Run tanpa batas kuota & tanpa opsi medali gratis di website.
-- Jatah 4 medali gratis per kelas tetap diberikan panitia langsung ke Wali Kelas.
-- Di website pendaftaran hanya ada 2 pilihan: beli medali (Rp13.000) atau tanpa medali (gratis).
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

-- Hapus kunci 1 jabatan per kelas agar tidak memblokir pendaftaran baru
drop index if exists public.funrun_core_role_per_class;

-- Perbarui register_funrun: tanpa batas kuota & tanpa otomatis medali gratis
create or replace function public.register_funrun(
  p_full_name text,
  p_status text,
  p_class_id smallint,
  p_want_medal boolean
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
  v_name text := btrim(regexp_replace(p_full_name, '\s+', ' ', 'g'));
begin
  perform pg_advisory_xact_lock(hashtext('funrun_register'));

  select * into s from public.settings where id;
  if not s.funrun_open then
    raise exception 'FUNRUN_CLOSED';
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

  select count(*)::int into v_total_count from public.funrun_participants;

  -- Pilih nomor dada acak yang belum terpakai, otomatis melebar tanpa batas kuota
  select n::smallint into v_bib
  from generate_series(1, greatest(500, v_total_count + 200)) n
  where not exists (select 1 from public.funrun_participants f where f.bib_number = n)
  order by random()
  limit 1;

  return query
  insert into public.funrun_participants as f (bib_number, full_name, status, class_id, medal, payment_status)
  values (v_bib, v_name, p_status, p_class_id, v_medal, v_pay)
  returning f.code, f.bib_number, f.medal, f.payment_status;
end;
$$;

revoke all on function public.register_funrun from public, anon, authenticated;
