import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RealtimeBracket } from "@/components/RealtimeBracket";
import {
  getCompetitionBySlug,
  getCompetitions,
  getMatchesByCompetition,
  getTeamsPublicByCompetition,
} from "@/lib/data";

async function BaganDetailBody({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [comp, allComps] = await Promise.all([
    getCompetitionBySlug(slug),
    getCompetitions(),
  ]);

  if (!comp || comp.kind !== "team") {
    notFound();
  }

  const [matches, teams] = await Promise.all([
    getMatchesByCompetition(comp.id),
    getTeamsPublicByCompetition(comp.id),
  ]);

  const teamComps = allComps.filter((c) => c.kind === "team");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Navigasi cepat antar cabang lomba */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {teamComps.map((c) => (
          <Link
            key={c.slug}
            href={`/bagan/${c.slug}`}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-lg px-3.5 text-sm font-semibold transition-colors ${
              c.slug === comp.slug
                ? "bg-navy text-white"
                : "border border-border-warm bg-card text-ink hover:border-navy"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-navy sm:text-5xl">
            Bagan {comp.name}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {teams.length} tim terdaftar
            {comp.location ? ` | Lokasi: ${comp.location}` : ""}
          </p>
        </div>
        <Link
          href={`/daftar/${comp.slug}`}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-navy px-4 text-sm font-bold text-navy hover:bg-navy hover:text-white"
        >
          Daftar Tim {comp.name}
        </Link>
      </div>

      <RealtimeBracket
        key={comp.id}
        competitionId={comp.id}
        competitionName={comp.name}
        initialMatches={matches}
        teams={teams}
      />
    </div>
  );
}

export default function BaganDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl border border-border-warm bg-card" />
        </div>
      }
    >
      <BaganDetailBody params={params} />
    </Suspense>
  );
}
