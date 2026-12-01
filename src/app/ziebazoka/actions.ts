"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  isAdminAuthenticated,
  verifyAdminPassword,
} from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { PaymentStatus, TeamStatus } from "@/lib/supabase/types";

export interface ZiebazokaLoginState {
  error?: string;
}

// Rate limiter sederhana in-memory untuk mencegah brute-force password /ziebazoka
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 6;
const WINDOW_MS = 5 * 60 * 1000;

export async function ziebazokaLoginAction(
  _prev: ZiebazokaLoginState | null,
  formData: FormData
): Promise<ZiebazokaLoginState> {
  const hdrs = await headers();
  const ip =
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "unknown";

  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (record && now < record.resetAt && record.count >= MAX_ATTEMPTS) {
    return {
      error: "Terlalu banyak percobaan gagal. Coba lagi dalam 5 menit.",
    };
  }

  const password = String(formData.get("password") ?? "");
  if (!password.trim()) {
    return { error: "Masukkan password terlebih dahulu." };
  }

  if (!verifyAdminPassword(password)) {
    const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
    loginAttempts.set(ip, {
      count: nextCount,
      resetAt: record && now < record.resetAt ? record.resetAt : now + WINDOW_MS,
    });
    await new Promise((r) => setTimeout(r, 400));
    return { error: "Password salah." };
  }

  loginAttempts.delete(ip);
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

  revalidatePath("/");
  revalidatePath("/ziebazoka");
  return { ok: true };
}
