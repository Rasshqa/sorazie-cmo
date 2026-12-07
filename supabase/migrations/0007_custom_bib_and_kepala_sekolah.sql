-- 0007: Dukungan nomor dada khusus (custom_bib) dan status khusus 'kepala_sekolah'
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

alter table public.funrun_participants
  add column if not exists custom_bib text;

-- Perbarui check constraint status agar menerima 'kepala_sekolah'
alter table public.funrun_participants
  drop constraint if exists funrun_participants_status_check;

alter table public.funrun_participants
  add constraint funrun_participants_status_check
  check (status in ('wali_kelas', 'guru_mapel', 'tu', 'ketua_kelas', 'sekretaris', 'bendahara', 'siswa', 'kepala_sekolah'));

-- Perbarui constraint class_required agar 'kepala_sekolah' tidak wajib memilih kelas
alter table public.funrun_participants
  drop constraint if exists class_required;

alter table public.funrun_participants
  add constraint class_required
  check ((status in ('guru_mapel', 'tu', 'kepala_sekolah')) or class_id is not null);

-- Daftarkan Kepala Sekolah SMKN 1 Cianjur dengan nomor dada khusus SMAKZIE1
insert into public.funrun_participants (
  bib_number,
  custom_bib,
  full_name,
  status,
  class_id,
  medal,
  payment_status,
  ready_5km,
  ready_pace9,
  has_medical_history,
  ready_schedule,
  terms_confirmed_at
)
values (
  (select coalesce(max(bib_number), 0) + 1 from public.funrun_participants),
  'SMAKZIE1',
  'Dra. Rusmini M.M.Pd.',
  'kepala_sekolah',
  null,
  'tanpa',
  'tidak_perlu',
  true,
  true,
  false,
  true,
  now()
)
on conflict do nothing;
