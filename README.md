# Sorazie Class Meeting - SMK Negeri 1 Cianjur

Website pendaftaran lomba, Fun Run (nomor dada acak maks 500 peserta), bagan pertandingan realtime (sistem gugur + perebutan juara 3), dan dashboard rekap panitia/admin.

## Stack

- **Next.js 16** (App Router, TypeScript, Tailwind CSS)
- **Supabase** (Postgres, Auth, Realtime, Row Level Security)
- **Vercel** (Hosting)

## Cara Setup Supabase

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** lalu jalankan isi file [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql).
3. Jalankan isi file [supabase/seed.sql](supabase/seed.sql) untuk mengisi 6 cabang lomba dan 50 kelas SMKN 1 Cianjur.
4. Salin `.env.example` menjadi `.env.local` dan isi nilainya dari **Project Settings -> API** di Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ```
5. Buat akun Admin dan Panitia di **Authentication -> Users**, lalu masukkan `user_id`-nya ke tabel `public.staff` lewat SQL Editor:
   ```sql
   -- Contoh Admin (bisa rekap, export CSV, verifikasi bayar, dan kelola semua bagan)
   insert into public.staff (user_id, display_name, role, competition_ids)
   values ('UUID-USER-ADMIN', 'Admin OSIS', 'admin', '{}');

   -- Contoh Panitia cabang lomba tertentu (misal id 4 = Futsal, 5 = Tenis Meja)
   insert into public.staff (user_id, display_name, role, competition_ids)
   values ('UUID-USER-PANITIA', 'Panitia Futsal', 'panitia', '{4}');
   ```

## Menjalankan Lokal

```bash
pnpm install
pnpm dev
```

Buka `http://localhost:3000`.

## Deploy ke Vercel

1. Push repo ke GitHub lalu impor di Vercel.
2. Tambahkan 3 environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) di pengaturan proyek Vercel.
3. Deploy.
