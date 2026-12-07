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

export interface AdminFunrunSummary {
  total: number;
  paidMedals: number;
  paidDone: number;
  tanpaMedals: number;
  freeMedals: number;
  confirmedCount: number;
  medicalCount: number;
}

export interface AdminClassRecapRow {
  classId: number;
  total: number;
  paidMedals: number;
  paidDone: number;
  tanpaMedals: number;
  confirmed: number;
  medicalCount: number;
}

const INITIAL_FUNRUN_PAGE_SIZE = 25;
const INITIAL_TEAMS_PAGE_SIZE = 15;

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
    { data: frPageRows, count: frTotalCount },
    { data: teamPageRows, count: teamTotalCount },
    { data: matchRows },
    { data: teamPublicRows },
    summaryRpc,
    classRecapRpc,
  ] = await Promise.all([
    admin.from("settings").select("*").eq("id", true).single(),
    admin.from("classes").select("*").order("sort", { ascending: true }),
    admin.from("competitions").select("*").order("sort", { ascending: true }),
    // Hanya muat halaman pertama (25 peserta) agar super ringan & hemat bandwidth
    admin
      .from("funrun_participants")
      .select("*, classes(name)", { count: "exact" })
      .order("bib_number", { ascending: true })
      .range(0, INITIAL_FUNRUN_PAGE_SIZE - 1),
    // Hanya muat halaman pertama (15 tim)
    admin
      .from("teams")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(0, INITIAL_TEAMS_PAGE_SIZE - 1),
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
    admin.rpc("admin_funrun_summary"),
    admin.rpc("admin_class_recap"),
  ]);

  const settings: GlobalSettings = (settingsRow as GlobalSettings) ?? {
    id: true,
    funrun_open: true,
    funrun_quota: 400,
    medal_stock: 200,
    medal_contact_name: "Zenisti",
    medal_contact_phone: "6287737049689",
  };

  const initialFunrun: FunrunParticipant[] = (frPageRows ?? []).map((r) => {
    const cls = r.classes as unknown as { name: string } | null;
    const rec = r as Record<string, unknown>;
    return {
      id: r.id,
      code: r.code,
      bib_number: r.bib_number,
      custom_bib:
        typeof rec.custom_bib === "string" ? rec.custom_bib : null,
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

  // Ringkasan angka dari RPC Postgres (fallback ringan jika migrasi 0006 belum dijalankan)
  let summary: AdminFunrunSummary;
  let classRecapRows: AdminClassRecapRow[];

  const rpcSumRaw = Array.isArray(summaryRpc.data)
    ? summaryRpc.data[0]
    : summaryRpc.data;

  if (!summaryRpc.error && rpcSumRaw) {
    const s = rpcSumRaw as Record<string, number>;
    summary = {
      total: Number(s.total ?? frTotalCount ?? 0),
      paidMedals: Number(s.paid_medals ?? 0),
      paidDone: Number(s.paid_done ?? 0),
      tanpaMedals: Number(s.tanpa_medals ?? 0),
      freeMedals: Number(s.free_medals ?? 0),
      confirmedCount: Number(s.confirmed_count ?? 0),
      medicalCount: Number(s.medical_count ?? 0),
    };
    classRecapRows = (
      (classRecapRpc.data as Record<string, number>[] | null) ?? []
    ).map((r) => ({
      classId: Number(r.class_id),
      total: Number(r.total ?? 0),
      paidMedals: Number(r.paid_medals ?? 0),
      paidDone: Number(r.paid_done ?? 0),
      tanpaMedals: Number(r.tanpa_medals ?? 0),
      confirmed: Number(r.confirmed ?? 0),
      medicalCount: Number(r.medical_count ?? 0),
    }));
  } else {
    // Fallback sebelum SQL 0006 dijalankan: tarik hanya kolom minimal (tanpa join/nama)
    const { data: lightRows } = await admin
      .from("funrun_participants")
      .select(
        "class_id, medal, payment_status, terms_confirmed_at, has_medical_history"
      );
    const list = (lightRows ?? []) as Record<string, unknown>[];
    let paidMedals = 0;
    let paidDone = 0;
    let tanpaMedals = 0;
    let freeMedals = 0;
    let confirmedCount = 0;
    let medicalCount = 0;
    const byClass = new Map<number, AdminClassRecapRow>();

    for (const p of list) {
      if (p.medal === "berbayar") {
        paidMedals++;
        if (p.payment_status === "lunas") paidDone++;
      } else if (p.medal === "tanpa") {
        tanpaMedals++;
      } else if (p.medal === "gratis") {
        freeMedals++;
      }
      if (p.terms_confirmed_at) confirmedCount++;
      if (p.has_medical_history) medicalCount++;

      if (typeof p.class_id === "number") {
        const entry = byClass.get(p.class_id) ?? {
          classId: p.class_id,
          total: 0,
          paidMedals: 0,
          paidDone: 0,
          tanpaMedals: 0,
          confirmed: 0,
          medicalCount: 0,
        };
        entry.total++;
        if (p.medal === "berbayar") {
          entry.paidMedals++;
          if (p.payment_status === "lunas") entry.paidDone++;
        } else if (p.medal === "tanpa") {
          entry.tanpaMedals++;
        }
        if (p.terms_confirmed_at) entry.confirmed++;
        if (p.has_medical_history) entry.medicalCount++;
        byClass.set(p.class_id, entry);
      }
    }

    summary = {
      total: frTotalCount ?? list.length,
      paidMedals,
      paidDone,
      tanpaMedals,
      freeMedals,
      confirmedCount,
      medicalCount,
    };
    classRecapRows = Array.from(byClass.values());
  }

  const matchesByComp: Record<number, MatchRow[]> = {};
  for (const m of (matchRows ?? []) as MatchRow[]) {
    (matchesByComp[m.competition_id] ??= []).push(m);
  }

  const teamPublicList = (teamPublicRows ?? []) as TeamPublic[];
  const teamsPublicByComp: Record<number, TeamPublic[]> = {};
  for (const t of teamPublicList) {
    (teamsPublicByComp[t.competition_id] ??= []).push(t);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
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
        initialFunrun={initialFunrun}
        initialFunrunTotal={frTotalCount ?? initialFunrun.length}
        funrunSummary={summary}
        classRecapData={classRecapRows}
        initialTeams={(teamPageRows ?? []) as Team[]}
        initialTeamsTotal={teamTotalCount ?? (teamPageRows ?? []).length}
        allTeamsPublic={teamPublicList}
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
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="h-[540px] animate-pulse rounded-2xl border border-border-warm bg-card" />
        </div>
      }
    >
      <ZiebazokaContent />
    </Suspense>
  );
}
