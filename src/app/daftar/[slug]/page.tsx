import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { TeamForm } from "@/components/TeamForm";
import { getClasses, getCompetitionBySlug } from "@/lib/data";
import { createFormToken } from "@/lib/security";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function DaftarTimBody({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "fun-run") {
    redirect("/daftar/fun-run");
  }

  const [competition, classes] = await Promise.all([
    getCompetitionBySlug(slug),
    getClasses(),
  ]);

  if (!competition || competition.kind !== "team") {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          href={`/lomba/${competition.slug}`}
          className="inline-flex min-h-10 items-center text-sm font-semibold text-ink-muted hover:text-navy"
        >
          Kembali ke Detail {competition.name}
        </Link>
      </div>

      <div className="rounded-2xl border border-border-warm bg-card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-brand">
          Pendaftaran Tim Perwakilan Jurusan
        </p>
        <h1 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
          {competition.name}
        </h1>
        {competition.format_label && (
          <p className="mt-1 text-sm text-ink-muted">
            Format: {competition.format_label}
            {competition.location ? ` | Lokasi: ${competition.location}` : ""}
          </p>
        )}

        <div className="mt-6 border-t border-border-warm pt-6">
          <TeamForm
            competition={competition}
            classes={classes}
            connected={isSupabaseConfigured()}
            formToken={createFormToken()}
          />
        </div>
      </div>
    </div>
  );
}

export default function DaftarTimPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <div className="h-[520px] animate-pulse rounded-2xl border border-border-warm bg-card" />
        </div>
      }
    >
      <DaftarTimBody params={params} />
    </Suspense>
  );
}
