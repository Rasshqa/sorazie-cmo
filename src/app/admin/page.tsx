import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logoutAction } from "@/app/login/actions";
import { AdminDashboard } from "@/components/AdminDashboard";
import { getStaffSession } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type {
  Competition,
  FunrunParticipant,
  GlobalSettings,
  Team,
} from "@/lib/supabase/types";

export const metadata = {
  title: "Dashboard Admin Rekap",
};

async function AdminContent() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (session.staff.role !== "admin") redirect("/panitia");

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
        SUPABASE_SERVICE_ROLE_KEY belum diatur di environment variable.
      </div>
    );
  }

  const [{ data: settingsRow }, { data: compRows }, { data: frRows }, { data: teamRows }] =
    await Promise.all([
      admin.from("settings").select("*").eq("id", true).single(),
      admin.from("competitions").select("*").order("sort", { ascending: true }),
      admin
        .from("funrun_participants")
        .select("*, classes(name)")
        .order("bib_number", { ascending: true }),
      admin
        .from("teams")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

  const settings: GlobalSettings = (settingsRow as GlobalSettings) ?? {
    id: true,
    funrun_open: true,
    funrun_quota: 500,
    medal_stock: 200,
    medal_contact_name: "Zenisti",
    medal_contact_phone: "6287737049689",
  };

  const funrun: FunrunParticipant[] = (frRows ?? []).map((r) => {
    const cls = r.classes as unknown as { name: string } | null;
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
      created_at: r.created_at,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-border-warm pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand">
            Dashboard Rekap Admin
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-tight text-navy sm:text-4xl">
            Halo, {session.staff.display_name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/panitia"
            className="inline-flex min-h-10 items-center rounded-lg border border-navy px-4 text-sm font-bold text-navy hover:bg-navy hover:text-white"
          >
            Kelola Bagan Lomba
          </Link>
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

      <AdminDashboard
        settings={settings}
        competitions={(compRows ?? []) as Competition[]}
        funrun={funrun}
        teams={(teamRows ?? []) as Team[]}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl border border-border-warm bg-card" />
        }
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}
