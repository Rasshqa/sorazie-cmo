import Link from "next/link";
import { Suspense } from "react";
import { FunrunForm } from "@/components/FunrunForm";
import { getClasses, getFunrunStats } from "@/lib/data";

export const metadata = {
  title: "Daftar Fun Run",
};

async function FunrunPageBody() {
  const [classes, { stats, connected }] = await Promise.all([
    getClasses(),
    getFunrunStats(),
  ]);

  const freeRemaining = Math.max(0, stats.free_quota - stats.free_registered);
  const openRemaining = Math.max(0, stats.open_quota - stats.open_registered);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-border-warm bg-card p-6 sm:p-8 lg:col-span-7">
        <div className="mb-6 border-b border-border-warm pb-4">
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
            Pendaftaran Fun Run
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Nomor dada (001 sampai {stats.quota}) diberikan secara acak begitu
            kamu mendaftar.
          </p>

          {connected && (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-green-200 bg-green-50/70 px-3.5 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-green-900">
                  Perwakilan Kelas (Gratis)
                </p>
                <p className="font-display mt-0.5 text-2xl font-extrabold leading-none text-navy">
                  {freeRemaining}
                  <span className="ml-1 font-sans text-xs font-semibold text-ink-muted">
                    / {stats.free_quota} tersisa
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-border-warm bg-surface-alt px-3.5 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Kuota Terbuka (Umum)
                </p>
                <p className="font-display mt-0.5 text-2xl font-extrabold leading-none text-navy">
                  {openRemaining}
                  <span className="ml-1 font-sans text-xs font-semibold text-ink-muted">
                    / {stats.open_quota} tersisa
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>

        <FunrunForm classes={classes} stats={stats} connected={connected} />
      </div>

      {/* Ringkasan Ketentuan */}
      <aside className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl bg-navy p-6 text-white">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-orange-300">
            Catatan Penting
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-200">
            <li>
              Per kelas wajib 4 orang (wali kelas, KM, sekretaris, bendahara)
              dengan medali gratis.
            </li>
            <li>
              Jika pengurus kelas berhalangan, slot medali gratis boleh
              dialihkan ke teman sekelas. Tetap isi nama kamu sendiri, lalu
              pilih status sesuai jabatan yang digantikan (misal mewakili KM,
              pilih Ketua kelas).
            </li>
            <li>
              Rute melewati 9 pos. Kumpulkan 9 cap berbeda di nomor dada agar
              berhak ikut doorprize.
            </li>
            <li>
              Dress code: baju putih. Putra boleh bercelana pendek. Putri tidak
              boleh legging, berkerudung, dan tetap pakai kaus kaki.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-border-warm bg-card p-5 text-sm">
          <p className="font-bold text-navy">Sudah pernah mendaftar?</p>
          <p className="mt-1 text-ink-muted">
            Lupa nomor dada atau kode pendaftaran? Cari data kamu di halaman Cek
            Status.
          </p>
          <Link
            href="/cek"
            className="mt-3 inline-flex min-h-10 items-center font-bold text-brand underline-offset-4 hover:underline"
          >
            Buka Cek Status
          </Link>
        </div>
      </aside>
    </div>
  );
}

export default function DaftarFunrunPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-ink-muted hover:text-navy"
      >
        Kembali ke Beranda
      </Link>
      <Suspense
        fallback={
          <div className="h-[520px] animate-pulse rounded-2xl border border-border-warm bg-card" />
        }
      >
        <FunrunPageBody />
      </Suspense>
    </div>
  );
}
