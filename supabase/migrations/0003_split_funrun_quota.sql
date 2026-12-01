-- 0003: Pisahkan kuota Fun Run menjadi:
-- 1) Kuota Perwakilan Kelas: 200 slot (50 kelas x 4 orang, medali gratis)
-- 2) Kuota Terbuka (warga SMKN 1 Cianjur): default 200 slot (bisa diatur admin di /ziebazoka)
--    Peserta kuota terbuka boleh memilih beli medali Rp13.000 atau tanpa medali (gratis).
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

alter table public.settings
  add column if not exists open_quota smallint not null default 200
  check (open_quota between 0 and 799);

-- Pastikan funrun_quota = 200 + open_quota (default 400)
update public.settings
set open_quota = greatest(0, funrun_quota - 200),
    funrun_quota = 200 + greatest(0, funrun_quota - 200)
where id = true;

-- Perbarui register_funrun agar kuota perwakilan kelas (200) tidak termakan kuota terbuka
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
  v_is_rep boolean;
  v_class_free_count int;
  v_open_count int;
  v_total_quota int;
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

  v_is_rep := p_status in ('wali_kelas', 'ketua_kelas', 'sekretaris', 'bendahara');
  v_total_quota := 200 + s.open_quota;

  if v_is_rep then
    -- Cek maksimal 4 medali gratis per kelas
    select count(*)::int into v_class_free_count
    from public.funrun_participants f
    where f.class_id = p_class_id and f.medal = 'gratis';

    if v_class_free_count >= 4 then
      raise exception 'CLASS_REP_FULL';
    end if;

    v_medal := 'gratis';
    v_pay := 'tidak_perlu';
  else
    -- Cek kuota terbuka warga SMKN 1 Cianjur
    select count(*)::int into v_open_count
    from public.funrun_participants f
    where f.medal <> 'gratis';

    if v_open_count >= s.open_quota then
      raise exception 'OPEN_QUOTA_FULL';
    end if;

    if p_want_medal then
      v_medal := 'berbayar';
      v_pay := 'menunggu';
    else
      v_medal := 'tanpa';
      v_pay := 'tidak_perlu';
    end if;
  end if;

  select n::smallint into v_bib
  from generate_series(1, v_total_quota) n
  where not exists (select 1 from public.funrun_participants f where f.bib_number = n)
  order by random()
  limit 1;

  if v_bib is null then
    raise exception 'FUNRUN_FULL';
  end if;

  return query
  insert into public.funrun_participants as f (bib_number, full_name, status, class_id, medal, payment_status)
  values (v_bib, v_name, p_status, p_class_id, v_medal, v_pay)
  returning f.code, f.bib_number, f.medal, f.payment_status;
end;
$$;

revoke all on function public.register_funrun from public, anon, authenticated;

-- Perbarui funrun_stats untuk menampilkan kuota perwakilan kelas & kuota terbuka secara terpisah
drop function if exists public.funrun_stats();

create or replace function public.funrun_stats()
returns table (
  registered int,
  quota int,
  free_registered int,
  free_quota int,
  open_registered int,
  open_quota int,
  is_open boolean
)
language sql
security definer
set search_path = public
stable
as $$
  select
    (select count(*)::int from public.funrun_participants) as registered,
    (200 + s.open_quota)::int as quota,
    (select count(*)::int from public.funrun_participants where medal = 'gratis') as free_registered,
    200 as free_quota,
    (select count(*)::int from public.funrun_participants where medal <> 'gratis') as open_registered,
    s.open_quota::int as open_quota,
    s.funrun_open as is_open
  from public.settings s
  where s.id;
$$;

grant execute on function public.funrun_stats to anon, authenticated;
