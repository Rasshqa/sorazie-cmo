import Link from "next/link";
import { Suspense } from "react";
import { FunrunForm } from "@/components/FunrunForm";
import { SorazieMascotInline } from "@/components/SorazieMascot";
import { MEDAL_CONTACT, MEDAL_CONTACT_STAFF } from "@/lib/constants";
import { getCachedFormToken, getClasses, getFunrunStats } from "@/lib/data";

export const metadata = {
  title: "Daftar Fun Run",
};

async function FunrunPageBody() {
  const [classes, { stats, connected }, formToken] = await Promise.all([
    getClasses(),
    getFunrunStats(),
    getCachedFormToken(),
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-border-warm bg-card p-6 sm:p-8 lg:col-span-7">
        <div className="mb-6 border-b border-border-warm pb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
                Pendaftaran Fun Run
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Nomor dada diberikan secara acak begitu kamu mendaftar.
                Pendaftaran Fun Run ditutup{" "}
                <strong>Senin, 7 Desember pukul 15.00 WIB</strong>.
              </p>
            </div>
            <div className="shrink-0">
              <SorazieMascotInline pose="run" size="sm" />
            </div>
          </div>

          {connected && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-200 bg-green-50/70 px-4 py-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-green-900">
                  Peserta Terdaftar
                </p>
                <p className="font-display mt-0.5 text-2xl font-extrabold leading-none text-navy">
                  {stats.registered}
                  <span className="ml-1.5 font-sans text-xs font-semibold text-ink-muted">
                    peserta
                  </span>
                </p>
              </div>
              <span className="rounded-full bg-green-700 px-3 py-1 text-xs font-bold text-white">
                Tanpa Batas Kuota
              </span>
            </div>
          )}
        </div>

        <FunrunForm
          classes={classes}
          stats={stats}
          connected={connected}
          formToken={formToken}
        />
      </div>

      {/* Ringkasan Ketentuan */}
      <aside className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl bg-navy p-6 text-white">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-orange-300">
            Catatan Penting
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-200">
            <li>
              Pendaftaran Fun Run terbuka untuk seluruh warga SMKN 1 Cianjur
              tanpa batas kuota peserta.
            </li>
            <li>
              Di website pendaftaran hanya tersedia 2 pilihan: gratis tanpa
              medali atau beli medali Rp13.000.
            </li>
            <li>
              Jatah 4 medali gratis per kelas tetap diberikan panitia langsung
              kepada Wali Kelas (pembagiannya diatur langsung oleh Wali Kelas).
            </li>
            <li>
              Konfirmasi beli medali: Siswa/i ke {MEDAL_CONTACT.name} (
              {MEDAL_CONTACT.displayPhone}), Guru &amp; TU ke{" "}
              {MEDAL_CONTACT_STAFF.name} ({MEDAL_CONTACT_STAFF.displayPhone}).
            </li>
            <li>
              <strong className="text-orange-300">
                Wajib hadir pukul 06.00 pagi
              </strong>{" "}
              untuk briefing dan pemanasan bersama.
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
