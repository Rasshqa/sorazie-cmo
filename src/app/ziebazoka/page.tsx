import type { Metadata } from "next";
import { Suspense } from "react";
import { ziebazokaLogoutAction } from "@/app/ziebazoka/actions";
import { AdminDashboard } from "@/components/AdminDashboard";
import { ZiebazokaLoginForm } from "@/components/ZiebazokaLoginForm";
import { isAdminAuthenticated } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type {
  ClassItem,
  Competition,
  FunrunParticipant,
  GlobalSettings,
  MatchRow,
  Team,
  TeamPublic,
} from "@/lib/supabase/types";

export const metadata: Metadata = {
  title: "Panel Ziebazoka",
  robots: { index: false, follow: false },
};

async function ZiebazokaContent() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return <ZiebazokaLoginForm />;
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
          SUPABASE_SERVICE_ROLE_KEY belum diatur di environment variable.
        </div>
      </div>
    );
  }

  const [
    { data: settingsRow },
    { data: classRows },
    { data: compRows },
    { data: frRows },
    { data: teamRows },
    { data: matchRows },
    { data: teamPublicRows },
  ] = await Promise.all([
    admin.from("settings").select("*").eq("id", true).single(),
    admin.from("classes").select("*").order("sort", { ascending: true }),
    admin.from("competitions").select("*").order("sort", { ascending: true }),
    admin
      .from("funrun_participants")
      .select("*, classes(name)")
      .order("bib_number", { ascending: true }),
    admin.from("teams").select("*").order("created_at", { ascending: false }),
    admin
      .from("matches")
      .select("*")
      .order("round", { ascending: true })
      .order("position", { ascending: true }),
    admin
      .from("teams_public")
      .select("*")
      .order("grade", { ascending: true })
      .order("jurusan", { ascending: true }),
  ]);

  const settings: GlobalSettings = (settingsRow as GlobalSettings) ?? {
    id: true,
    funrun_open: true,
    funrun_quota: 400,
    medal_stock: 200,
    medal_contact_name: "Zenisti",
    medal_contact_phone: "6287737049689",
  };

  const funrun: FunrunParticipant[] = (frRows ?? []).map((r) => {
    const cls = r.classes as unknown as { name: string } | null;
    const rec = r as Record<string, unknown>;
    return {
      id: r.id,
      code: r.code,
      bib_number: r.bib_number,
      full_name: r.full_name,
      status: r.status,
      class_id: r.class_id,
      class_name: cls?.name ?? null,
      medal: r.medal,
      payment_status: r.payment_status,
      ready_5km: Boolean(rec.ready_5km),
      ready_pace9: Boolean(rec.ready_pace9),
      has_medical_history: Boolean(rec.has_medical_history),
      medical_history_note:
        typeof rec.medical_history_note === "string"
          ? rec.medical_history_note
          : null,
      ready_schedule: Boolean(rec.ready_schedule),
      terms_confirmed_at:
        typeof rec.terms_confirmed_at === "string"
          ? rec.terms_confirmed_at
          : null,
      created_at: r.created_at,
    };
  });

  const matchesByComp: Record<number, MatchRow[]> = {};
  for (const m of (matchRows ?? []) as MatchRow[]) {
    (matchesByComp[m.competition_id] ??= []).push(m);
  }

  const teamsPublicByComp: Record<number, TeamPublic[]> = {};
  for (const t of (teamPublicRows ?? []) as TeamPublic[]) {
    (teamsPublicByComp[t.competition_id] ??= []).push(t);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-3 border-b border-border-warm pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand">
            Panel Admin &amp; Panitia Ziebazoka
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
            Rekap &amp; Manajemen Sorazie
          </h1>
        </div>
        <form action={ziebazokaLogoutAction}>
          <button
            type="submit"
            className="inline-flex min-h-10 items-center rounded-lg border border-border-warm bg-card px-4 text-sm font-semibold text-ink-muted hover:border-navy hover:text-navy"
          >
            Keluar
          </button>
        </form>
      </div>

      <AdminDashboard
        settings={settings}
        classes={(classRows ?? []) as ClassItem[]}
        competitions={(compRows ?? []) as Competition[]}
        funrun={funrun}
        teams={(teamRows ?? []) as Team[]}
        matchesByComp={matchesByComp}
        teamsPublicByComp={teamsPublicByComp}
      />
    </div>
  );
}

export default function ZiebazokaPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl border border-border-warm bg-card" />
        </div>
      }
    >
      <ZiebazokaContent />
    </Suspense>
  );
}
