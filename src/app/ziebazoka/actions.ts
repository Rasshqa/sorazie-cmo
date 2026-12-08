"use server";

import { revalidatePath, updateTag } from "next/cache";
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  isAdminAuthenticated,
  verifyAdminPassword,
} from "@/lib/auth";
import {
  consumeRateLimit,
  getClientIp,
  resetRateLimit,
} from "@/lib/security";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type {
  FunrunParticipant,
  PaymentStatus,
  Team,
  TeamStatus,
} from "@/lib/supabase/types";

export interface ZiebazokaLoginState {
  error?: string;
}

const MAX_IP_ATTEMPTS = 5;
const MAX_GLOBAL_ATTEMPTS = 20;
const LOGIN_WINDOW_SEC = 15 * 60; // 15 menit

export async function ziebazokaLoginAction(
  _prev: ZiebazokaLoginState | null,
  formData: FormData
): Promise<ZiebazokaLoginState> {
  const password = String(formData.get("password") ?? "");
  if (!password.trim()) {
    return { error: "Masukkan password terlebih dahulu." };
  }

  const ip = await getClientIp();

  // Rate limit terpusat di Postgres (tahan 50+ thread paralel lintas instance Vercel)
  const [ipLimit, globalLimit] = await Promise.all([
    consumeRateLimit("admin_login", ip, MAX_IP_ATTEMPTS, LOGIN_WINDOW_SEC),
    consumeRateLimit(
      "admin_login",
      "global",
      MAX_GLOBAL_ATTEMPTS,
      LOGIN_WINDOW_SEC
    ),
  ]);

  if (!ipLimit.allowed) {
    const mins = Math.max(1, Math.ceil(ipLimit.retryAfterSec / 60));
    return {
      error: `Terlalu banyak percobaan login dari perangkat ini. Coba lagi dalam ${mins} menit.`,
    };
  }

  if (!globalLimit.allowed) {
    const mins = Math.max(1, Math.ceil(globalLimit.retryAfterSec / 60));
    return {
      error: `Akses login sementara dikunci karena lonjakan percobaan gagal. Coba lagi dalam ${mins} menit.`,
    };
  }

  if (!verifyAdminPassword(password)) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Password salah." };
  }

  // Login berhasil: bersihkan counter percobaan untuk IP ini & global
  await Promise.all([
    resetRateLimit("admin_login", ip),
    resetRateLimit("admin_login", "global"),
  ]);

  await createAdminSessionCookie();
  revalidatePath("/ziebazoka");
  return {};
}

export async function ziebazokaLogoutAction() {
  await clearAdminSessionCookie();
  revalidatePath("/ziebazoka");
}

async function requireAdminDb() {
  const authed = await isAdminAuthenticated();
  if (!authed) return null;
  return createAdminSupabaseClient();
}

export async function updateFunrunSettingsAction(input: {
  openQuota: number;
  medalStock: number;
}): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Sesi habis. Silakan login ulang." };

  const openQuota = Math.floor(Number(input.openQuota));
  const stock = Math.floor(Number(input.medalStock));

  if (Number.isNaN(openQuota) || openQuota < 0 || openQuota > 799) {
    return {
      ok: false,
      error: "Kuota terbuka harus antara 0 sampai 799 (di luar 200 perwakilan kelas).",
    };
  }
  if (Number.isNaN(stock) || stock < 0 || stock > 5000) {
    return { ok: false, error: "Stok medali tidak valid." };
  }

  const totalQuota = 200 + openQuota;
  const { error } = await admin
    .from("settings")
    .update({
      open_quota: openQuota,
      funrun_quota: totalQuota,
      medal_stock: stock,
    })
    .eq("id", true);

  if (error) {
    return {
      ok: false,
      error:
        "Gagal menyimpan pengaturan. Pastikan migrasi 0003_split_funrun_quota.sql sudah dijalankan di Supabase.",
    };
  }

  revalidatePath("/");
  revalidatePath("/daftar/fun-run");
  revalidatePath("/ziebazoka");
  return { ok: true };
}

export async function updateFunrunPaymentAction(
  participantId: string,
  paymentStatus: PaymentStatus
): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Akses ditolak." };

  const { error } = await admin
    .from("funrun_participants")
    .update({ payment_status: paymentStatus })
    .eq("id", participantId);

  if (error) return { ok: false, error: "Gagal mengubah status pembayaran." };

  revalidatePath("/ziebazoka");
  return { ok: true };
}

export async function deleteFunrunParticipantAction(
  participantId: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Akses ditolak." };

  const { error } = await admin
    .from("funrun_participants")
    .delete()
    .eq("id", participantId);

  if (error) return { ok: false, error: "Gagal menghapus peserta." };

  updateTag("funrun-stats");
  revalidatePath("/");
  revalidatePath("/daftar/fun-run");
  revalidatePath("/ziebazoka");
  return { ok: true };
}

export async function updateTeamStatusAction(
  teamId: string,
  status: TeamStatus
): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Akses ditolak." };

  const { error } = await admin
    .from("teams")
    .update({ status })
    .eq("id", teamId);

  if (error) return { ok: false, error: "Gagal mengubah status tim." };

  updateTag("brackets");
  revalidatePath("/ziebazoka");
  revalidatePath("/bagan");
  return { ok: true };
}

export async function deleteTeamAction(
  teamId: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Akses ditolak." };

  const { error } = await admin.from("teams").delete().eq("id", teamId);
  if (error) return { ok: false, error: "Gagal menghapus tim." };

  updateTag("brackets");
  revalidatePath("/ziebazoka");
  revalidatePath("/bagan");
  return { ok: true };
}

export async function toggleFunrunOpenAction(
  isOpen: boolean
): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Akses ditolak." };

  const { error } = await admin
    .from("settings")
    .update({ funrun_open: isOpen })
    .eq("id", true);

  if (error) return { ok: false, error: "Gagal memperbarui status Fun Run." };

  updateTag("funrun-stats");
  revalidatePath("/");
  revalidatePath("/daftar/fun-run");
  revalidatePath("/ziebazoka");
  return { ok: true };
}

export async function toggleCompetitionOpenAction(
  competitionId: number,
  isOpen: boolean
): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Akses ditolak." };

  const { error } = await admin
    .from("competitions")
    .update({ is_open: isOpen })
    .eq("id", competitionId);

  if (error) return { ok: false, error: "Gagal memperbarui status lomba." };

  updateTag("competitions");
  revalidatePath("/");
  revalidatePath("/ziebazoka");
  return { ok: true };
}

export interface AdminFunrunPageResult {
  ok: boolean;
  error?: string;
  items: FunrunParticipant[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export async function fetchAdminFunrunPageAction(input: {
  page: number;
  pageSize?: number;
  search?: string;
  classFilter?: string;
  medalFilter?: string;
}): Promise<AdminFunrunPageResult> {
  const pageSize = input.pageSize === 50 ? 50 : 25;
  const page = Math.max(1, Math.floor(Number(input.page) || 1));

  const admin = await requireAdminDb();
  if (!admin) {
    return {
      ok: false,
      error: "Sesi habis. Silakan login ulang.",
      items: [],
      totalCount: 0,
      page,
      pageSize,
    };
  }

  let query = admin
    .from("funrun_participants")
    .select("*, classes(name)", { count: "exact" });

  const classFilter = input.classFilter ?? "semua";
  if (classFilter === "panitia") {
    query = query.eq("status", "panitia");
  } else if (classFilter === "non-kelas") {
    query = query.is("class_id", null).neq("status", "panitia");
  } else if (classFilter !== "semua" && /^\d+$/.test(classFilter)) {
    query = query.eq("class_id", Number(classFilter));
  }

  const medalFilter = input.medalFilter ?? "semua";
  if (medalFilter === "menunggu") {
    query = query.eq("medal", "berbayar").eq("payment_status", "menunggu");
  } else if (medalFilter === "lunas") {
    query = query.eq("medal", "berbayar").eq("payment_status", "lunas");
  } else if (medalFilter === "berbayar") {
    query = query.eq("medal", "berbayar");
  } else if (medalFilter === "tanpa") {
    query = query.eq("medal", "tanpa");
  } else if (medalFilter === "gratis") {
    query = query.eq("medal", "gratis");
  } else if (medalFilter === "riwayat") {
    query = query.eq("has_medical_history", true);
  } else if (medalFilter === "belum-konfirmasi") {
    query = query.is("terms_confirmed_at", null);
  } else if (medalFilter === "sudah-konfirmasi") {
    query = query.not("terms_confirmed_at", "is", null);
  }

  const rawSearch = (input.search ?? "").trim().slice(0, 80);
  if (rawSearch.length > 0) {
    const upper = rawSearch.toUpperCase();
    if (/^\d{1,5}$/.test(rawSearch)) {
      query = query.eq("bib_number", Number(rawSearch));
    } else if (/^[A-F0-9]{8}$/.test(upper)) {
      query = query.eq("code", upper);
    } else {
      const safe = rawSearch.replace(/[%_\\]/g, "");
      if (safe.length > 0) {
        query = query.ilike("full_name", `%${safe}%`);
      }
    }
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await query
    .order("bib_number", { ascending: true })
    .range(from, to);

  if (error) {
    return {
      ok: false,
      error: "Gagal memuat halaman peserta.",
      items: [],
      totalCount: 0,
      page,
      pageSize,
    };
  }

  const items: FunrunParticipant[] = (data ?? []).map((r) => {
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

  return {
    ok: true,
    items,
    totalCount: count ?? items.length,
    page,
    pageSize,
  };
}

export interface AdminTeamsPageResult {
  ok: boolean;
  error?: string;
  items: Team[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export async function fetchAdminTeamsPageAction(input: {
  page: number;
  pageSize?: number;
  compFilter?: string;
}): Promise<AdminTeamsPageResult> {
  const pageSize = 15;
  const page = Math.max(1, Math.floor(Number(input.page) || 1));

  const admin = await requireAdminDb();
  if (!admin) {
    return {
      ok: false,
      error: "Sesi habis. Silakan login ulang.",
      items: [],
      totalCount: 0,
      page,
      pageSize,
    };
  }

  let query = admin.from("teams").select("*", { count: "exact" });
  const compFilter = input.compFilter ?? "semua";
  if (compFilter !== "semua" && /^\d+$/.test(compFilter)) {
    query = query.eq("competition_id", Number(compFilter));
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return {
      ok: false,
      error: "Gagal memuat daftar tim.",
      items: [],
      totalCount: 0,
      page,
      pageSize,
    };
  }

  return {
    ok: true,
    items: (data ?? []) as Team[],
    totalCount: count ?? 0,
    page,
    pageSize,
  };
}

export async function fetchFilteredFunrunRecapAction(input: {
  filter: string;
  classFilter?: string;
}): Promise<{
  ok: boolean;
  items: {
    bib_number: number;
    code: string;
    full_name: string;
    status: string;
    class_name: string | null;
    medal: string;
    payment_status: string;
    has_medical_history: boolean;
    medical_history_note: string | null;
    confirmed: boolean;
  }[];
}> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, items: [] };

  let query = admin
    .from("funrun_participants")
    .select(
      "bib_number, code, full_name, status, medal, payment_status, has_medical_history, medical_history_note, terms_confirmed_at, classes(name)"
    );

  const classFilter = input.classFilter ?? "semua";
  if (classFilter === "panitia") {
    query = query.eq("status", "panitia");
  } else if (classFilter === "non-kelas") {
    query = query.is("class_id", null).neq("status", "panitia");
  } else if (classFilter !== "semua" && /^\d+$/.test(classFilter)) {
    query = query.eq("class_id", Number(classFilter));
  }

  const f = input.filter;
  if (f === "menunggu") {
    query = query.eq("medal", "berbayar").eq("payment_status", "menunggu");
  } else if (f === "lunas") {
    query = query.eq("medal", "berbayar").eq("payment_status", "lunas");
  } else if (f === "berbayar") {
    query = query.eq("medal", "berbayar");
  } else if (f === "tanpa") {
    query = query.eq("medal", "tanpa");
  } else if (f === "gratis") {
    query = query.eq("medal", "gratis");
  } else if (f === "riwayat") {
    query = query.eq("has_medical_history", true);
  } else if (f === "belum-konfirmasi") {
    query = query.is("terms_confirmed_at", null);
  } else if (f === "sudah-konfirmasi") {
    query = query.not("terms_confirmed_at", "is", null);
  }

  const { data, error } = await query
    .order("bib_number", { ascending: true })
    .limit(1000);

  if (error || !data) return { ok: false, items: [] };

  return {
    ok: true,
    items: data.map((r) => {
      const cls = r.classes as unknown as { name: string } | null;
      return {
        bib_number: r.bib_number,
        code: r.code,
        full_name: r.full_name,
        status: r.status,
        class_name: cls?.name ?? null,
        medal: r.medal,
        payment_status: r.payment_status,
        has_medical_history: Boolean(r.has_medical_history),
        medical_history_note: r.medical_history_note ?? null,
        confirmed: Boolean(r.terms_confirmed_at),
      };
    }),
  };
}
