-- 0002: Bagan berbasis label tim (contoh "XII PPLG") + Golden Ticket
-- Slot bagan diisi langsung oleh panitia, tidak bergantung pada pendaftaran tim di website.
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

drop table if exists public.matches cascade;

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  competition_id smallint not null references public.competitions (id) on delete cascade,
  round smallint not null,                  -- 1 = babak pertama
  position smallint not null,               -- posisi dalam babak (berdasarkan bagan penuh)
  is_third_place boolean not null default false,
  slot_a text,                              -- label tim, contoh "XII PPLG"
  slot_b text,
  entry_a boolean not null default false,   -- slot diisi langsung oleh panitia
  entry_b boolean not null default false,
  golden_a boolean not null default false,  -- slot untuk tim Golden Ticket (lewati 1 babak)
  golden_b boolean not null default false,
  score_a smallint,
  score_b smallint,
  winner text check (winner in ('a', 'b')),
  status text not null default 'menunggu' check (status in ('menunggu', 'berlangsung', 'selesai')),
  next_match_id uuid references public.matches (id) on delete set null,
  next_slot text check (next_slot in ('a', 'b')),
  loser_next_match_id uuid references public.matches (id) on delete set null,
  loser_next_slot text check (loser_next_slot in ('a', 'b')),
  updated_at timestamptz not null default now(),
  unique (competition_id, round, position, is_third_place)
);

alter table public.matches enable row level security;
create policy "public read matches" on public.matches for select using (true);

alter publication supabase_realtime add table public.matches;
