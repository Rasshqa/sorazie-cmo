import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SorazieMascotHero } from "@/components/SorazieMascot";
import { getCompetitions, getFunrunStats } from "@/lib/data";

async function FunrunQuotaPill() {
  const { stats, connected } = await getFunrunStats();

  return (
    <div className="mt-6 max-w-md rounded-xl border border-border-warm bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
          Peserta Fun Run
        </span>
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-bold text-green-900">
          Tanpa Batas Kuota
        </span>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        {connected ? (
          <span className="font-display text-2xl font-extrabold text-navy">
            {stats.registered}{" "}
            <span className="font-sans text-xs font-semibold text-ink-muted">
              peserta sudah terdaftar
            </span>
          </span>
        ) : (
          <span className="text-sm font-bold text-navy">
            Terbuka untuk seluruh warga SMKN 1 Cianjur
          </span>
        )}
      </div>
      {connected && !stats.is_open && (
        <p className="mt-2 text-xs font-semibold text-red-700">
          Pendaftaran Fun Run sedang ditutup oleh panitia.
        </p>
      )}
    </div>
  );
}

async function TeamCompetitionsList() {
  const all = await getCompetitions();
  const teamCompetitions = all.filter((c) => c.kind === "team");

  if (teamCompetitions.length === 0) {
    return (
      <div className="rounded-xl border border-border-warm bg-card p-6 text-sm text-ink-muted">
        Belum ada data lomba tim yang tersedia.
      </div>
    );
  }

  return (
    <div className="divide-y divide-border-warm overflow-hidden rounded-2xl border border-border-warm bg-card">
      {teamCompetitions.map((comp, idx) => (
        <article
          key={comp.slug}
          className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-brand">
                0{idx + 1}
              </span>
              <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy">
                {comp.name}
              </h3>
              {!comp.is_open && (
                <span className="rounded bg-surface-alt px-2 py-0.5 text-xs font-semibold text-ink-muted">
                  Tutup
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
              <span>
                {comp.format_label ?? "Format & ketentuan menyusul"}
              </span>
              {comp.location && <span>Lokasi: {comp.location}</span>}
              {comp.contacts.length > 0 && (
                <span>
                  CP: {comp.contacts.map((c) => c.name).join(", ")}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href={`/lomba/${comp.slug}`}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-warm bg-surface px-4 text-sm font-semibold text-navy transition-colors hover:border-navy hover:bg-surface-alt"
            >
              Ketentuan
            </Link>
            <Link
              href={`/daftar/${comp.slug}`}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-navy-soft"
            >
              Daftar Tim
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="sorazie-hero-bg border-b border-border-warm">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-7 sm:px-6 sm:pb-14 sm:pt-12">
          <div className="grid items-center gap-6 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-8">
              {/* Emblem resmi seperti di bagian atas poster Sorazie */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <div className="inline-flex items-center gap-2.5 rounded-full border border-border-warm bg-white px-3.5 py-1.5 shadow-xs">
                  <Image
                    src="/logos/smakzie.png"
                    alt="Logo SMK Negeri 1 Cianjur"
                    width={28}
                    height={34}
                    priority
                    className="h-7 w-auto"
                  />
                  <Image
                    src="/logos/mpk.png"
                    alt="Logo MPK Smakzie"
                    width={28}
                    height={28}
                    priority
                    className="h-7 w-auto"
                  />
                  <Image
                    src="/logos/ziebazoka.png"
                    alt="Logo Ziebazoka OSIS-MPK"
                    width={28}
                    height={34}
                    priority
                    className="h-7 w-auto"
                  />
                </div>
                <span className="rounded-full bg-white/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand shadow-2xs sm:text-xs">
                  Fun Run Ditutup Senin, 7 Desember 15.00 WIB
                </span>
              </div>

              <div className="mt-4 sm:mt-5">
                <Image
                  src="/logos/sorazie.png"
                  alt="Sorazie"
                  width={360}
                  height={120}
                  priority
                  className="h-16 w-auto sm:h-24"
                />
                <h1 className="font-display mt-2 text-3xl font-extrabold uppercase leading-none tracking-tight text-navy sm:text-5xl">
                  Class Meeting SMK Negeri 1 Cianjur
                </h1>
              </div>

              <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-ink-muted sm:mt-4 sm:text-base">
                Daftar Fun Run untuk langsung mendapatkan nomor dada acak,
                daftarkan tim perwakilan angkatan jurusan, dan pantau bagan
                pertandingan secara realtime.
              </p>

              <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:items-center sm:gap-3">
                <Link
                  href="/daftar/fun-run"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-6 text-base font-bold text-white shadow-xs transition-colors hover:bg-brand-bright active:scale-[0.99]"
                >
                  Daftar Fun Run
                </Link>
                <Link
                  href="/bagan"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-navy bg-white/60 px-6 text-base font-bold text-navy transition-colors hover:bg-navy hover:text-white active:scale-[0.99]"
                >
                  Lihat Bagan Lomba
                </Link>
                <Link
                  href="/cek"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-navy underline-offset-4 hover:underline"
                >
                  Cek Status Pendaftaran
                </Link>
              </div>

              <Suspense
                fallback={
                  <div className="mt-6 h-20 max-w-md animate-pulse rounded-xl border border-border-warm bg-card/70" />
                }
              >
                <FunrunQuotaPill />
              </Suspense>
            </div>

            {/* Maskot Sorazie Interaktif */}
            <div className="flex justify-center pt-2 md:col-span-4 md:justify-end md:pt-0">
              <SorazieMascotHero />
            </div>
          </div>
        </div>
      </section>

      {/* Sorazie Fun Run Panel (Navy seperti kotak ketentuan di poster) */}
      <section className="mx-auto max-w-5xl px-4 pt-12 sm:px-6">
        <div className="overflow-hidden rounded-2xl bg-navy text-white">
          <div className="h-1.5 w-full bg-brand-bright" />
          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-wider text-orange-300">
                Agenda Utama
              </p>
              <h2 className="font-display mt-2 text-4xl font-extrabold uppercase leading-none tracking-tight sm:text-5xl">
                Sorazie Fun Run
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                Terbuka untuk seluruh guru, staf TU, dan siswa-siswi SMKN 1
                Cianjur tanpa batas kuota. Setiap pendaftar langsung mendapat
                nomor dada acak.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/daftar/fun-run"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-bright px-5 text-sm font-bold text-white transition-colors hover:bg-brand"
                >
                  Isi Form Fun Run
                </Link>
                <Link
                  href="/lomba/fun-run"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-500 px-5 text-sm font-semibold text-white transition-colors hover:border-white"
                >
                  Ketentuan Lengkap
                </Link>
              </div>
            </div>

            <div className="grid gap-4 text-sm sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-xl bg-navy-soft p-4">
                <p className="font-bold text-orange-300">Opsi Medali di Website</p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  Pilih gratis tanpa medali (tetap dapat nomor undian) atau beli
                  medali Rp13.000. Siswa hubungi Teh Zenisti, Guru &amp; TU
                  hubungi Ibu Eva.
                </p>
              </div>
              <div className="rounded-xl bg-navy-soft p-4">
                <p className="font-bold text-orange-300">Jatah 4 Medali / Kelas</p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  Panitia tetap memberikan 4 medali gratis per kelas langsung
                  kepada Wali Kelas (pembagiannya diatur langsung oleh Wali
                  Kelas).
                </p>
              </div>
              <div className="rounded-xl bg-navy-soft p-4">
                <p className="font-bold text-orange-300">Rute 9 Pos &amp; Doorprize</p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  Nomor dada wajib dipakai sampai akhir acara. Kumpulkan 9 cap
                  berbeda di tiap pos untuk berhak ikut undian doorprize.
                </p>
              </div>
              <div className="rounded-xl bg-navy-soft p-4">
                <p className="font-bold text-orange-300">Dress Code</p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  Baju putih. Putra boleh bercelana pendek. Putri tidak memakai
                  legging, berkerudung, dan tetap memakai kaus kaki.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mata Lomba Tim */}
      <section className="mx-auto max-w-5xl px-4 pt-14 sm:px-6">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand">
              Pendaftaran Perwakilan Jurusan
            </p>
            <h2 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
              Mata Lomba Tim
            </h2>
          </div>
          <Link
            href="/bagan"
            className="text-sm font-semibold text-navy underline-offset-4 hover:underline"
          >
            Pantau bagan pertandingan realtime
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-xl border border-border-warm bg-card"
                />
              ))}
            </div>
          }
        >
          <TeamCompetitionsList />
        </Suspense>
      </section>

      {/* Ketentuan Umum */}
      <section className="mx-auto max-w-5xl px-4 pt-14 sm:px-6">
        <div className="rounded-2xl border border-border-warm bg-surface-alt p-6 sm:p-8">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy sm:text-3xl">
            Ketentuan Umum Lomba Tim
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink">
            <li className="flex gap-3">
              <span className="font-bold text-brand">1.</span>
              <span>
                Peserta adalah siswa-siswi aktif SMK Negeri 1 Cianjur kelas X,
                XI, dan XII (kecuali siswa yang sedang melaksanakan kegiatan
                PKL).
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-brand">2.</span>
              <span>
                Pendaftaran tim berlaku per angkatan per jurusan (bukan per
                kelas, kecuali Fun Run) untuk jurusan PS, TJKT, PPLG, MPLB, dan
                AKKUL.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-brand">3.</span>
              <span>
                Jurusan yang tidak mengirimkan perwakilan pada cabang lomba yang
                diwajibkan akan didiskualifikasi.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-brand">4.</span>
              <span>
                Pertandingan menggunakan sistem gugur dengan perebutan juara 3.
                Hasil skor dapat dipantau langsung di halaman Bagan.
              </span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
