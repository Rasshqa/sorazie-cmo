-- Data lomba dari poster. Basket & voli: jumlah anggota menyusul (null = belum ditentukan).
insert into public.competitions (slug, name, kind, format_label, min_members, max_members, gender_rule, location, rules, contacts, sort) values
  ('fun-run', 'Fun Run', 'individual', 'Perorangan', null, null, 'bebas', null,
    array[
      'Terbuka untuk guru, staf TU, dan siswa SMKN 1 Cianjur.',
      'Setiap kelas wajib mengirim 4 orang: wali kelas, ketua kelas, sekretaris, dan bendahara. Keempatnya mendapat medali gratis.',
      'Jika ketua kelas, sekretaris, atau bendahara berhalangan, slot medali gratis boleh dialihkan ke teman sekelas.',
      'Peserta tambahan boleh ikut gratis tanpa medali, atau dengan medali seharga Rp13.000.',
      'Setiap peserta mendapat nomor dada acak. Nomor dada wajib dipakai dan tidak boleh hilang sampai acara selesai.',
      'Rute melewati 9 pos. Setiap pos memberi 1 cap di nomor dada. Peserta dengan 9 cap lengkap berhak ikut undian doorprize.',
      'Dress code: baju putih. Putra boleh bercelana pendek. Putri tidak memakai legging, berkerudung, dan memakai kaus kaki.'
    ],
    '[{"name": "Teh Zenisti", "phone": "6287737049689"}]', 1),
  ('basket-putra', 'Basketball Putra', 'team', '9 orang putra (termasuk cadangan)', 9, 9, 'putra', null,
    array[
      'Siswa aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).',
      'Setiap angkatan per jurusan (bukan per kelas) wajib mengirimkan 1 tim putra berisi 9 orang (termasuk cadangan).',
      'Jurusan yang tidak mengikuti akan didiskualifikasi.'
    ], '[]', 2),
  ('basket-putri', 'Basketball Putri', 'team', '9 orang putri (termasuk cadangan)', 9, 9, 'putri', null,
    array[
      'Siswi aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).',
      'Setiap angkatan per jurusan (bukan per kelas) wajib mengirimkan 1 tim putri berisi 9 orang (termasuk cadangan).',
      'Jurusan yang tidak mengikuti akan didiskualifikasi.'
    ], '[]', 3),
  ('voli-putra', 'Volleyball Putra', 'team', '4 sampai 6 orang putra', 4, 6, 'putra', null,
    array[
      'Siswa aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).',
      'Setiap angkatan per jurusan (bukan per kelas) mengirimkan 1 tim putra berisi minimal 4 sampai 6 orang.',
      'Jurusan yang tidak mengikuti akan didiskualifikasi.'
    ],
    '[{"name": "Teh Fadilah", "phone": "6281809609215"}, {"name": "Teh Kiara", "phone": "6287803827400"}]', 4),
  ('voli-putri', 'Volleyball Putri', 'team', '4 sampai 6 orang putri', 4, 6, 'putri', null,
    array[
      'Siswi aktif SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).',
      'Setiap angkatan per jurusan (bukan per kelas) mengirimkan 1 tim putri berisi minimal 4 sampai 6 orang.',
      'Jurusan yang tidak mengikuti akan didiskualifikasi.'
    ],
    '[{"name": "Teh Fadilah", "phone": "6281809609215"}, {"name": "Teh Kiara", "phone": "6287803827400"}]', 5),
  ('futsal', 'Futsal Tournament Putra', 'team', '8 orang putra', 8, 8, 'putra', null,
    array[
      'Siswa SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).',
      'Setiap angkatan jurusan wajib mengirimkan 8 orang putra (termasuk kiper dan cadangan).',
      'Jurusan yang tidak mengikuti akan didiskualifikasi.'
    ],
    '[{"name": "Kang Fikriyandi", "phone": "6285283277404"}, {"name": "Teh Aura Septiani", "phone": "6289507434519"}]', 6),
  ('tenis-meja', 'Turnamen Tenis Meja', 'team', 'Ganda campuran', 2, 2, 'campuran', null,
    array[
      'Siswa SMKN 1 Cianjur kelas X, XI, dan XII (selain siswa yang sedang PKL).',
      'Setiap angkatan jurusan wajib mengirimkan 1 orang putra dan 1 orang putri (ganda campuran).',
      'Jurusan yang tidak mengikuti akan didiskualifikasi.'
    ],
    '[{"name": "Teh Julfa", "phone": "6285320426183"}, {"name": "Kang Denis", "phone": "6287787790785"}]', 7),
  ('badminton', 'Turnamen Badminton', 'team', 'Ganda campuran', 2, 2, 'campuran', 'GOR',
    array[
      'Merupakan siswa-siswi SMKN 1 Cianjur.',
      'Setiap angkatan per jurusan wajib mengirimkan 2 orang perwakilan tim ganda campuran (putra dan putri).',
      'Pendaftaran dibuka dari tanggal 2 sampai 5 Desember 2026.',
      'Wajib membawa raket masing-masing.',
      'Jurusan yang tidak mengikuti akan didiskualifikasi.'
    ],
    '[{"name": "Teh Nacila", "phone": "6287751438465"}, {"name": "Teh Nazwa", "phone": "6285798732005"}]', 8);

insert into public.classes (name, grade, jurusan, sort) values
  ('X PS 1', 'X', 'PS', 1),
  ('X PS 2', 'X', 'PS', 2),
  ('X PS 3', 'X', 'PS', 3),
  ('X PS 4', 'X', 'PS', 4),
  ('X TJKT 1', 'X', 'TJKT', 5),
  ('X TJKT 2', 'X', 'TJKT', 6),
  ('X TJKT 3', 'X', 'TJKT', 7),
  ('X PPLG 1', 'X', 'PPLG', 8),
  ('X PPLG 2', 'X', 'PPLG', 9),
  ('X PPLG 3', 'X', 'PPLG', 10),
  ('X MPLB 1', 'X', 'MPLB', 11),
  ('X MPLB 2', 'X', 'MPLB', 12),
  ('X MPLB 3', 'X', 'MPLB', 13),
  ('X MPLB 4', 'X', 'MPLB', 14),
  ('X MPLB 5', 'X', 'MPLB', 15),
  ('X AKKUL 1', 'X', 'AKKUL', 16),
  ('X AKKUL 2', 'X', 'AKKUL', 17),
  ('X AKKUL 3', 'X', 'AKKUL', 18),
  ('X AKKUL 4', 'X', 'AKKUL', 19),
  ('XI PS-BR 1', 'XI', 'PS', 20),
  ('XI PS-BR 2', 'XI', 'PS', 21),
  ('XI PS-BD 1', 'XI', 'PS', 22),
  ('XI TJKT-TK 1', 'XI', 'TJKT', 23),
  ('XI TJKT-TK 2', 'XI', 'TJKT', 24),
  ('XI TJKT-AT 1', 'XI', 'TJKT', 25),
  ('XI PPLG-RPL 1', 'XI', 'PPLG', 26),
  ('XI PPLG-RPL 2', 'XI', 'PPLG', 27),
  ('XI PPLG-RPL 3', 'XI', 'PPLG', 28),
  ('XI MPLB-MP 1', 'XI', 'MPLB', 29),
  ('XI MPLB-MP 2', 'XI', 'MPLB', 30),
  ('XI MPLB-MP 3', 'XI', 'MPLB', 31),
  ('XI MPLB-ML 1', 'XI', 'MPLB', 32),
  ('XI MPLB-ML 2', 'XI', 'MPLB', 33),
  ('XI AKKUL-AK 1', 'XI', 'AKKUL', 34),
  ('XI AKKUL-AK 2', 'XI', 'AKKUL', 35),
  ('XI AKKUL-AK 3', 'XI', 'AKKUL', 36),
  ('XI AKKUL-PB 1', 'XI', 'AKKUL', 37),
  ('XII MPLB-MP 1', 'XII', 'MPLB', 38),
  ('XII MPLB-MP 3', 'XII', 'MPLB', 39),
  ('XII MPLB-ML 2', 'XII', 'MPLB', 40),
  ('XII PS-BR 1', 'XII', 'PS', 41),
  ('XII PS-BR 2', 'XII', 'PS', 42),
  ('XII PS-BD 1', 'XII', 'PS', 43),
  ('XII TJKT-TK 1', 'XII', 'TJKT', 44),
  ('XII TJKT-TK 2', 'XII', 'TJKT', 45),
  ('XII TJKT-TR 1', 'XII', 'TJKT', 46),
  ('XII PPLG-RPL 1', 'XII', 'PPLG', 47),
  ('XII AKKUL-AK 2', 'XII', 'AKKUL', 48),
  ('XII AKKUL-AK 3', 'XII', 'AKKUL', 49),
  ('XII AKKUL-PB 1', 'XII', 'AKKUL', 50);
