import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buildWaUrl, formatPhoneDisplay } from "@/lib/constants";
import { getCompetitionBySlug } from "@/lib/data";

async function CompetitionDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const comp = await getCompetitionBySlug(slug);

  if (!comp) {
    notFound();
  }

  const registerHref =
    comp.kind === "individual" ? "/daftar/fun-run" : `/daftar/${comp.slug}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex min-h-10 items-center text-sm font-semibold text-ink-muted hover:text-navy"
      >
        Kembali ke Beranda
      </Link>

      <div className="mt-4 rounded-2xl border border-border-warm bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-brand-soft px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-brand">
            {comp.kind === "individual" ? "Perorangan" : "Tim Jurusan"}
          </span>
          {!comp.is_open && (
            <span className="rounded bg-surface-alt px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ink-muted">
              Pendaftaran Tutup
            </span>
          )}
        </div>

        <h1 className="font-display mt-3 text-4xl font-extrabold uppercase leading-none tracking-tight text-navy sm:text-5xl">
          {comp.name}
        </h1>

        <dl className="mt-5 grid gap-3 border-y border-border-warm py-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Format Peserta
            </dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {comp.format_label ?? "Menyusul dari panitia"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Lokasi
            </dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {comp.location ?? "Akan diumumkan panitia"}
            </dd>
          </div>
        </dl>

        {/* Ketentuan */}
        <div className="mt-6 rounded-xl bg-navy p-5 text-white sm:p-6">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-orange-300">
            Ketentuan
          </h2>
          {comp.rules.length > 0 ? (
            <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-100">
              {comp.rules.map((rule, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="font-bold text-orange-300">{idx + 1}.</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-slate-300">
              Ketentuan lengkap untuk cabang lomba ini belum dicantumkan di
              poster dan akan diperbarui oleh panitia.
            </p>
          )}
        </div>

        {/* Contact Person */}
        <div className="mt-6">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-navy">
            Contact Person
          </h2>
          {comp.contacts.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {comp.contacts.map((cp) => (
                <a
                  key={cp.phone}
                  href={buildWaUrl(
                    cp.phone,
                    `Halo ${cp.name}, saya ingin bertanya tentang ${comp.name} Sorazie SMKN 1 Cianjur.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-14 items-center justify-between rounded-xl border border-border-warm bg-surface px-4 py-3 transition-colors hover:border-navy hover:bg-surface-alt"
                >
                  <div>
                    <p className="text-sm font-bold text-navy">{cp.name}</p>
                    <p className="text-xs text-ink-muted">
                      {formatPhoneDisplay(cp.phone)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-brand">WhatsApp</span>
                </a>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-ink-muted">
              Contact person belum dicantumkan.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={registerHref}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-brand px-6 text-base font-bold text-white transition-colors hover:bg-brand-bright"
          >
            {comp.kind === "individual" ? "Daftar Fun Run" : "Daftar Tim Lomba"}
          </Link>
          {comp.kind === "team" && (
            <Link
              href={`/bagan/${comp.slug}`}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-navy px-6 text-base font-bold text-navy transition-colors hover:bg-navy hover:text-white"
            >
              Lihat Bagan
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CompetitionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl border border-border-warm bg-card" />
        </div>
      }
    >
      <CompetitionDetailContent params={params} />
    </Suspense>
  );
}
