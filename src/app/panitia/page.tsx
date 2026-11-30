import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logoutAction } from "@/app/login/actions";
import { PanitiaDashboard } from "@/components/PanitiaDashboard";
import { getStaffSession } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { Competition, MatchRow, TeamPublic } from "@/lib/supabase/types";

export const metadata = {
  title: "Portal Panitia",
};

async function PanitiaContent() {
  const session = await getStaffSession();
  if (!session) {
    redirect("/login");
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
        SUPABASE_SERVICE_ROLE_KEY belum diatur di environment variable.
      </div>
    );
  }

  const { data: compRows } = await admin
    .from("competitions")
    .select("*")
    .eq("kind", "team")
    .order("sort", { ascending: true });

  const allTeamComps = (compRows ?? []) as Competition[];
  const allowedComps =
    session.staff.role === "admin"
      ? allTeamComps
      : allTeamComps.filter((c) =>
          session.staff.competition_ids.includes(c.id)
        );

  const allowedIds = allowedComps.map((c) => c.id);
  const matchesByComp: Record<number, MatchRow[]> = {};
  const teamsByComp: Record<number, TeamPublic[]> = {};

  if (allowedIds.length > 0) {
    const [{ data: matchRows }, { data: teamRows }] = await Promise.all([
      admin
        .from("matches")
        .select("*")
        .in("competition_id", allowedIds)
        .order("round", { ascending: true })
        .order("position", { ascending: true }),
      admin
        .from("teams_public")
        .select("*")
        .in("competition_id", allowedIds)
        .order("grade", { ascending: true })
        .order("jurusan", { ascending: true }),
    ]);

    for (const m of (matchRows ?? []) as MatchRow[]) {
      (matchesByComp[m.competition_id] ??= []).push(m);
    }
    for (const t of (teamRows ?? []) as TeamPublic[]) {
      (teamsByComp[t.competition_id] ??= []).push(t);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-border-warm pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand">
            Portal Panitia Lomba
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
            Halo, {session.staff.display_name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {session.staff.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex min-h-10 items-center rounded-lg border border-navy px-4 text-sm font-bold text-navy hover:bg-navy hover:text-white"
            >
              Dashboard Admin Rekap
            </Link>
          )}
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-lg border border-border-warm bg-card px-4 text-sm font-semibold text-ink-muted hover:border-navy hover:text-navy"
            >
              Keluar
            </button>
          </form>
        </div>
      </div>

      <PanitiaDashboard
        competitions={allowedComps}
        matchesByComp={matchesByComp}
        teamsByComp={teamsByComp}
      />
    </div>
  );
}

export default function PanitiaPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl border border-border-warm bg-card" />
        }
      >
        <PanitiaContent />
      </Suspense>
    </div>
  );
}
