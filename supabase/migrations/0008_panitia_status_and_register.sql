-- 0008: Dukungan status 'panitia' (tanpa kelas) + pendaftaran 64 panitia Fun Run
-- Jalankan seluruh isi file ini di Supabase SQL Editor.

-- 1. Perbarui check constraint status agar menerima 'panitia'
alter table public.funrun_participants
  drop constraint if exists funrun_participants_status_check;

alter table public.funrun_participants
  add constraint funrun_participants_status_check
  check (
    status in (
      'wali_kelas',
      'guru_mapel',
      'tu',
      'ketua_kelas',
      'sekretaris',
      'bendahara',
      'siswa',
      'kepala_sekolah',
      'panitia'
    )
  );

-- 2. Perbarui constraint class_required agar 'panitia' tidak wajib memilih kelas
alter table public.funrun_participants
  drop constraint if exists class_required;

alter table public.funrun_participants
  add constraint class_required
  check (
    (status in ('guru_mapel', 'tu', 'kepala_sekolah', 'panitia'))
    or class_id is not null
  );

-- 3. Update 42 panitia yang sudah terdaftar sebelumnya menjadi status 'panitia' tanpa kelas
--    (nomor dada, kode pendaftaran, dan pilihan medali tetap dipertahankan)
update public.funrun_participants
set
  status = 'panitia',
  class_id = null
where id in (
  'c72d84d6-e346-4bd5-8830-88798971ea4d', -- Rengganis Salindri Senja PH (#396)
  '7fd3930f-2a69-4e02-ad5c-77d191b2fb8c', -- Raisya Putri Patria (#554)
  '0c3c18b6-5648-4246-8775-e941851d316a', -- chairunnisa Salsabilla (#608)
  'f6a32160-aa12-454e-ae40-e6ef5a82f656', -- Syahnaz Aurelia Hilman (#699)
  '3b36c562-1d62-41a5-b1ca-c4d074874271', -- Melda Anggraeni Putri (#643)
  '4c45cbec-7bf0-45b5-bf90-e0fbc6bee65c', -- Fahriz Ananda Pratama (#694)
  '173c7737-af48-4fd7-ac4c-3f4a3f5d8a24', -- Khanesya Adinda Syahrifa (#691)
  '3bfa33c6-148f-4b45-963c-01f95e60d592', -- RESTI SUSWANTI (#685)
  '275982e0-e37c-483c-a7aa-22c2f9892b4f', -- Ridhatul Hamidah (#632)
  '5829e49d-ed75-41c7-a09a-8a36a3682258', -- Shofi Siti Nur Maulida (#678)
  '976cd8d9-dac8-46bb-87f3-eb70925ec925', -- Nirmala Astuti Aziz (#729)
  'ed48caa1-8448-4ebc-a2d6-220df2ffe424', -- Amaira Nissa Ramadhani (#640)
  '58f762f3-033b-4a02-ae05-f661801b8afd', -- Jihan Nuraeni (#416)
  'a4f9a6f5-5540-4d74-af80-02ca86ed6af7', -- Mutiara Anggraeni (#686)
  'b0383896-3789-4c48-83a1-71b2c8cd1ef2', -- Farrel Fawwaz Firjatuloh (#579)
  'f75eb23b-6248-4904-84f8-8a4fec48f86a', -- Astrid Reinata Futri (#600)
  '6acaab83-5bc1-44a2-8736-83e61d7d5e50', -- FAHAD WILDAN ANWARI (#661)
  '1c0f9e96-0f50-469d-9324-e73a7ae82e58', -- Sekarmadji Muhammad Djuanda (#704)
  '75841209-6dc4-493c-b040-8de6b4b05e71', -- Nafisya Octaviani Sofyan (#108)
  'c3dd69d9-c9b9-4325-80ac-a5085d319501', -- ST Bilqis Anita Ardi Al Najwa (#2)
  'f42c8ded-4327-4fc1-90da-47739bc24c59', -- Amsya Nurhafiza (#140)
  'ad4f04ec-2752-4a9f-9591-efe39caa29f8', -- Vanesha Deliana Fitri (#378)
  'e90fb0f9-e5f8-46ff-bb72-400fef22776e', -- Aninda Zahra Nirmala (#35)
  'e9410a8a-91a7-4e13-91f6-ccbd9a72b4a3', -- Sabrina Nathasya (#421)
  '50ddd240-5158-456e-9262-c7b0299b748b', -- Zalfa Nurfaizah (#528)
  '277a5db0-d53c-4b28-abfc-57517f38ecbc', -- Ayu Handini (#506)
  '313335ae-47c1-439f-9fef-90be047e89e2', -- Meilani Setiawan (#639)
  'a4177e2b-6784-4c02-b326-255fd03daadd', -- Syifa Lestari (#513)
  '952249b8-a2af-4705-89b2-88724e0c0c75', -- FANIA RAMDHAN (#583)
  '3ebdd613-a951-4c05-8df3-cb49a58cd90c', -- Raysa Anjani putri (#260)
  '18412c9d-0955-4d26-ab3f-9ccd07c1d8ce', -- M Ferdian (#145)
  'c146be75-4d19-44df-bd28-de4d36b2e945', -- Latifah Nurul Rahmah (#592)
  '46e515d7-113c-4097-90e8-958bdef4acd4', -- Firza Ramandha (#362)
  '323e70b9-d0f8-4b6b-a35f-7c6590d78dca', -- Devi siti Larasati (#552)
  'b465f49a-5e4c-4f58-a869-550e3d9220fd', -- Syafira Putri Oksamany (#659)
  '391de62f-db51-4521-a1c5-c02f3b3fd19c', -- Zenisti Naydelin (#574)
  '9c5627f0-11f5-4477-a3d3-f0a3ecbf243b', -- Aura Seftiani (#586)
  'b2e2db0f-f63a-413f-af53-61c7dcb7487d', -- Kanaya Adlin Hendarsyah (#617)
  '3fe93f03-c7cb-4137-beb7-fea45377bcc0', -- Kiara Dwiramadhani (#614)
  '760a1b68-4246-45d3-92f4-7cce3db5b2a8', -- Siti Fadilah (#276)
  'e3b3d607-3b64-4b28-aff7-961ea830fa48', -- Nacila Septyana Rinaldy (#126)
  '07c5bafd-f721-4d7e-82ec-0db671e79ed0'  -- Sakila Khumaira Riswanti (#692)
);

-- 4. Daftarkan 22 panitia baru dengan nomor dada angka acak unik, tanpa kelas, tanpa medali
do $$
declare
  v_name text;
  v_bib integer;
  v_names text[] := array[
    'Azzahra Fiqhia',
    'Ajeng Permata Hati',
    'Shafa Nida''ul',
    'Muhammad Hafizh',
    'Dera Rusmiati',
    'Kikania Rebee',
    'Maulida Kamalia',
    'Gema Ramadhan',
    'Yenita Anggraeni',
    'Erika Larissa',
    'Ahmad Fakhry Iskandar',
    'Nurftri Amelia',
    'Mega Siva',
    'Hilda Munjiah',
    'Nazwa Fauziah',
    'Nazhat Al Fadilah',
    'Ghiyas Inamul Haq',
    'Muhammad Fikriyandi',
    'Nazwa Daniansyah',
    'Ajeng Libya',
    'Denis Al Khahfi',
    'Siti Julfa'
  ];
begin
  foreach v_name in array v_names loop
    if not exists (
      select 1
      from public.funrun_participants
      where lower(trim(full_name)) = lower(trim(v_name))
        and status = 'panitia'
    ) then
      select g.n into v_bib
      from generate_series(1, 999) as g(n)
      where not exists (
        select 1 from public.funrun_participants p where p.bib_number = g.n
      )
      order by random()
      limit 1;

      if v_bib is null then
        select coalesce(max(bib_number), 0) + 1 into v_bib
        from public.funrun_participants;
      end if;

      insert into public.funrun_participants (
        bib_number,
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
        v_bib,
        v_name,
        'panitia',
        null,
        'tanpa',
        'tidak_perlu',
        true,
        true,
        false,
        true,
        now()
      );
    end if;
  end loop;
end $$;

-- 5. Tampilkan hasil seluruh panitia yang terdaftar (64 orang)
select
  lpad(bib_number::text, 3, '0') as no_dada,
  code,
  full_name,
  status,
  medal
from public.funrun_participants
where status = 'panitia'
order by bib_number asc;
