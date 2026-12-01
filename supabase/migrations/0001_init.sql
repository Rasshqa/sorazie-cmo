-- Sorazie Class Meeting: skema awal
-- Semua penulisan data lewat server (service role). Anon hanya boleh membaca data publik.

-- ===== Kelas =====
create table public.classes (
  id smallserial primary key,
  name text not null unique,
  grade text not null check (grade in ('X', 'XI', 'XII')),
  jurusan text not null,
  sort smallint not null
);

-- ===== Pengaturan global (1 baris) =====
create table public.settings (
  id boolean primary key default true check (id),
  funrun_open boolean not null default true,
  funrun_quota smallint not null default 400 check (funrun_quota between 1 and 999),
  medal_stock smallint not null default 200,
  medal_contact_name text not null default 'Teh Zenisti',
  medal_contact_phone text not null default '6287737049689'
);
insert into public.settings default values;

-- ===== Lomba =====
create table public.competitions (
  id smallserial primary key,
  slug text not null unique,
  name text not null,
  kind text not null check (kind in ('individual', 'team')),
  format_label text,              -- contoh: "Ganda campuran", "8 orang putra"
  min_members smallint,
  max_members smallint,
  gender_rule text check (gender_rule in ('putra', 'putri', 'campuran', 'bebas')),
  location text,
  rules text[] not null default '{}',
  contacts jsonb not null default '[]', -- [{ "name": "...", "phone": "62..." }]
  is_open boolean not null default true,
  sort smallint not null default 0
);

-- ===== Peserta Fun Run =====
create table public.funrun_participants (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  bib_number smallint not null unique check (bib_number > 0),
  full_name text not null check (char_length(full_name) between 2 and 80),
  status text not null check (status in (
    'wali_kelas', 'guru_mapel', 'tu', 'ketua_kelas', 'sekretaris', 'bendahara', 'siswa'
  )),
  class_id smallint references public.classes (id),
  medal text not null check (medal in ('gratis', 'berbayar', 'tanpa')),
  payment_status text not null default 'tidak_perlu'
    check (payment_status in ('tidak_perlu', 'menunggu', 'lunas')),
  created_at timestamptz not null default now(),
  constraint class_required check ((status in ('guru_mapel', 'tu')) or class_id is not null)
);

-- Satu wali kelas / KM / sekretaris / bendahara per kelas
create unique index funrun_core_role_per_class
  on public.funrun_participants (class_id, status)
  where status in ('wali_kelas', 'ketua_kelas', 'sekretaris', 'bendahara');

-- Cegah pendaftaran ganda (nama sama di kelas yang sama)
create unique index funrun_no_duplicate
  on public.funrun_participants (lower(full_name), coalesce(class_id, 0));

-- Daftar fun run + ambil nomor dada acak secara atomik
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
  v_name text := btrim(regexp_replace(p_full_name, '\s+', ' ', 'g'));
begin
  -- serialisasi supaya dua pendaftar bersamaan tidak berebut nomor yang sama
  perform pg_advisory_xact_lock(hashtext('funrun_register'));

  select * into s from public.settings where id;
  if not s.funrun_open then
    raise exception 'FUNRUN_CLOSED';
  end if;

  if p_status in ('guru_mapel', 'tu') then
    p_class_id := null;
  end if;

  select n::smallint into v_bib
  from generate_series(1, s.funrun_quota) n
  where not exists (select 1 from public.funrun_participants f where f.bib_number = n)
  order by random()
  limit 1;

  if v_bib is null then
    raise exception 'FUNRUN_FULL';
  end if;

  if p_status in ('wali_kelas', 'ketua_kelas', 'sekretaris', 'bendahara') then
    v_medal := 'gratis'; v_pay := 'tidak_perlu';
  elsif p_want_medal then
    v_medal := 'berbayar'; v_pay := 'menunggu';
  else
    v_medal := 'tanpa'; v_pay := 'tidak_perlu';
  end if;

  return query
  insert into public.funrun_participants as f (bib_number, full_name, status, class_id, medal, payment_status)
  values (v_bib, v_name, p_status, p_class_id, v_medal, v_pay)
  returning f.code, f.bib_number, f.medal, f.payment_status;
end;
$$;

revoke all on function public.register_funrun from public, anon, authenticated;

-- Statistik publik fun run (tanpa data pribadi)
create or replace function public.funrun_stats()
returns table (registered int, quota int, is_open boolean)
language sql
security definer
set search_path = public
stable
as $$
  select (select count(*)::int from public.funrun_participants), s.funrun_quota::int, s.funrun_open
  from public.settings s where s.id;
$$;
grant execute on function public.funrun_stats to anon, authenticated;

-- ===== Tim =====
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  competition_id smallint not null references public.competitions (id) on delete cascade,
  grade text not null check (grade in ('X', 'XI', 'XII')),
  jurusan text not null,
  rep_name text not null,
  rep_phone text not null,
  members jsonb not null default '[]', -- [{ "name": "...", "class": "...", "gender": "L|P" }]
  status text not null default 'terdaftar' check (status in ('terdaftar', 'diverifikasi', 'ditolak')),
  created_at timestamptz not null default now(),
  unique (competition_id, grade, jurusan)
);

-- Nama tim publik tanpa nomor HP / anggota
create view public.teams_public with (security_invoker = false) as
  select id, competition_id, grade, jurusan, (grade || ' ' || jurusan) as label, status
  from public.teams
  where status <> 'ditolak';

-- ===== Pertandingan (bagan) =====
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  competition_id smallint not null references public.competitions (id) on delete cascade,
  round smallint not null,          -- 1 = babak pertama
  position smallint not null,       -- urutan dalam babak
  is_third_place boolean not null default false,
  team_a uuid references public.teams (id) on delete set null,
  team_b uuid references public.teams (id) on delete set null,
  score_a smallint,
  score_b smallint,
  winner uuid references public.teams (id) on delete set null,
  is_bye boolean not null default false,
  status text not null default 'menunggu' check (status in ('menunggu', 'berlangsung', 'selesai')),
  next_match_id uuid references public.matches (id) on delete set null,
  next_slot text check (next_slot in ('a', 'b')),
  loser_next_match_id uuid references public.matches (id) on delete set null,
  loser_next_slot text check (loser_next_slot in ('a', 'b')),
  updated_at timestamptz not null default now(),
  unique (competition_id, round, position, is_third_place)
);

-- ===== Staf (admin & panitia) =====
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('admin', 'panitia')),
  competition_ids smallint[] not null default '{}'
);

-- ===== Row Level Security =====
alter table public.classes enable row level security;
alter table public.settings enable row level security;
alter table public.competitions enable row level security;
alter table public.funrun_participants enable row level security;
alter table public.teams enable row level security;
alter table public.matches enable row level security;
alter table public.staff enable row level security;

create policy "public read classes" on public.classes for select using (true);
create policy "public read competitions" on public.competitions for select using (true);
create policy "public read matches" on public.matches for select using (true);
create policy "staff read self" on public.staff for select to authenticated using (user_id = auth.uid());
-- funrun_participants, teams, settings: tanpa policy = tertutup untuk anon (dibaca lewat server/service role)

grant select on public.teams_public to anon, authenticated;

-- Realtime untuk bagan
alter publication supabase_realtime add table public.matches;
