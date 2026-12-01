import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getCompetitions, getFunrunStats } from "@/lib/data";

async function FunrunQuotaPill() {
  const { stats, connected } = await getFunrunStats();
  const freeRemaining = Math.max(0, stats.free_quota - stats.free_registered);
  const openRemaining = Math.max(0, stats.open_quota - stats.open_registered);
  const pct = Math.min(100, Math.round((stats.registered / stats.quota) * 100));

  return (
    <div className="mt-6 max-w-md rounded-xl border border-border-warm bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
          Kuota Fun Run
        </span>
        {connected ? (
          <span className="text-sm font-bold text-navy">
            {stats.registered} / {stats.quota} terdaftar
          </span>
        ) : (
          <span className="text-sm font-bold text-navy">
            Maksimal {stats.quota} peserta
          </span>
        )}
      </div>
      {connected && (
        <>
          <div
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-alt"
            role="progressbar"
            aria-valuenow={stats.registered}
            aria-valuemin={0}
            aria-valuemax={stats.quota}
            aria-label="Terisi kuota Fun Run"
          >
            <div
              className="h-full rounded-full bg-brand-bright transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border-warm pt-2.5 text-xs">
            <div>
              <p className="font-semibold text-ink-muted">Perwakilan Kelas</p>
              <p className="font-bold text-navy">
                Sisa {freeRemaining} / {stats.free_quota}
              </p>
              <p className="text-[11px] text-green-800">4 orang/kelas (gratis)</p>
            </div>
            <div>
              <p className="font-semibold text-ink-muted">Kuota Terbuka</p>
              <p className="font-bold text-navy">
                Sisa {openRemaining} / {stats.open_quota}
              </p>
              <p className="text-[11px] text-ink-muted">Warga SMKN 1 Cianjur</p>
            </div>
          </div>

          {!stats.is_open && (
            <p className="mt-2 text-xs font-semibold text-red-700">
              Pendaftaran Fun Run sedang ditutup oleh panitia.
            </p>
          )}
        </>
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
        <div className="mx-auto max-w-5xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
          {/* Emblem resmi seperti di bagian atas poster Sorazie */}
          <div className="flex flex-wrap items-center gap-3">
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
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Pendaftaran 2 sampai 5 Desember 2026
            </span>
          </div>

          <div className="mt-5">
            <Image
              src="/logos/sorazie.png"
              alt="Sorazie"
              width={360}
              height={120}
              priority
              className="h-20 w-auto sm:h-28"
            />
            <h1 className="font-display mt-2 text-3xl font-extrabold uppercase leading-none tracking-tight text-navy sm:text-5xl">
              Class Meeting SMK Negeri 1 Cianjur
            </h1>
          </div>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
            Daftar Fun Run untuk langsung mendapatkan nomor dada acak, daftarkan
            tim perwakilan angkatan jurusan, dan pantau bagan pertandingan secara
            realtime.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/daftar/fun-run"
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-6 text-base font-bold text-white transition-colors hover:bg-brand-bright"
            >
              Daftar Fun Run
            </Link>
            <Link
              href="/bagan"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-navy bg-transparent px-6 text-base font-bold text-navy transition-colors hover:bg-navy hover:text-white"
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
                Terbuka untuk guru, staf TU, dan siswa-siswi SMKN 1 Cianjur.
                Setiap pendaftar langsung mendapat nomor dada acak sesuai kuota
                yang tersedia.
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
                <p className="font-bold text-orange-300">Wajib 4 Orang / Kelas</p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  Wali kelas, ketua kelas, sekretaris, dan bendahara mendapat
                  medali gratis. Slot pengurus kelas boleh dialihkan ke teman
                  sekelas jika berhalangan.
                </p>
              </div>
              <div className="rounded-xl bg-navy-soft p-4">
                <p className="font-bold text-orange-300">Peserta Tambahan</p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  Gratis tanpa medali (tetap dapat nomor undian), atau pesan
                  medali Rp13.000 dengan menghubungi panitia.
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
