import Link from "next/link";
import { Suspense } from "react";
import { getCompetitions } from "@/lib/data";

export const metadata = {
  title: "Bagan Pertandingan",
};

async function BaganIndexList() {
  const all = await getCompetitions();
  const teamComps = all.filter((c) => c.kind === "team");

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      {teamComps.map((comp) => (
        <Link
          key={comp.slug}
          href={`/bagan/${comp.slug}`}
          className="group flex min-h-28 flex-col justify-between rounded-2xl border border-border-warm bg-card p-6 transition-colors hover:border-navy"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand">
              {comp.format_label ?? "Lomba Tim"}
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold uppercase tracking-tight text-navy group-hover:text-brand">
              {comp.name}
            </h2>
          </div>
          <p className="mt-4 text-sm font-semibold text-navy">
            Buka bagan realtime
          </p>
        </Link>
      ))}
    </div>
  );
}

export default function BaganIndexPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-wider text-brand">
        Sistem Gugur &amp; Perebutan Juara 3
      </p>
      <h1 className="font-display mt-1 text-4xl font-extrabold uppercase tracking-tight text-navy sm:text-5xl">
        Bagan Pertandingan
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
        Pilih cabang lomba di bawah untuk memantau hasil pertandingan. Skor
        diperbarui langsung oleh panitia secara realtime tanpa perlu refresh.
      </p>

      <Suspense
        fallback={
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-border-warm bg-card"
              />
            ))}
          </div>
        }
      >
        <BaganIndexList />
      </Suspense>
    </div>
  );
}
