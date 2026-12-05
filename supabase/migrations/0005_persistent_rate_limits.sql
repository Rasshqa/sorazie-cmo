-- 0005: Rate limiter terpusat & atomik di Postgres (tahan 50+ thread paralel lintas serverless instance Vercel).
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

create table if not exists public.rate_limits (
  key text primary key,
  hits int not null default 0,
  reset_at timestamptz not null
);

create index if not exists rate_limits_reset_at_idx
  on public.rate_limits (reset_at);

alter table public.rate_limits enable row level security;
-- Tidak ada policy untuk anon/authenticated: hanya service_role yang boleh mengakses.

create or replace function public.consume_rate_limit(
  p_key text,
  p_max int,
  p_window_sec int
) returns table (allowed boolean, remaining int, retry_after_sec int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.rate_limits;
  v_next_reset timestamptz := v_now + make_interval(secs => p_window_sec);
  v_retry int;
begin
  -- Serialisasi per key supaya 50 request paralel bersamaan tidak bisa balapan
  perform pg_advisory_xact_lock(hashtext('rl:' || p_key));

  -- Bersihkan entri kadaluarsa secara berkala agar tabel tetap ramping
  if random() < 0.02 then
    delete from public.rate_limits where reset_at < v_now - interval '1 hour';
  end if;

  select * into v_row from public.rate_limits where key = p_key;

  if not found or v_row.reset_at <= v_now then
    insert into public.rate_limits (key, hits, reset_at)
    values (p_key, 1, v_next_reset)
    on conflict (key) do update
      set hits = 1,
          reset_at = excluded.reset_at;

    return query select true, greatest(0, p_max - 1), 0;
    return;
  end if;

  if v_row.hits >= p_max then
    v_retry := greatest(1, ceil(extract(epoch from (v_row.reset_at - v_now)))::int);
    return query select false, 0, v_retry;
    return;
  end if;

  update public.rate_limits
  set hits = hits + 1
  where key = p_key;

  return query select true, greatest(0, p_max - (v_row.hits + 1)), 0;
end;
$$;

create or replace function public.reset_rate_limit(
  p_key text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.rate_limits where key = p_key;
end;
$$;

revoke all on function public.consume_rate_limit(text, int, int) from public, anon, authenticated;
revoke all on function public.reset_rate_limit(text) from public, anon, authenticated;
