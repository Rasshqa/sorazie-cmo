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
import type { PaymentStatus, TeamStatus } from "@/lib/supabase/types";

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
