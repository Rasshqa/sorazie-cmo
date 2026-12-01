"use server";

import { revalidatePath } from "next/cache";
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

export async function ziebazokaLoginAction(
  _prev: ZiebazokaLoginState | null,
  formData: FormData
): Promise<ZiebazokaLoginState> {
  const password = String(formData.get("password") ?? "");
  if (!password.trim()) {
    return { error: "Masukkan password terlebih dahulu." };
  }

  if (!verifyAdminPassword(password)) {
    return { error: "Password salah." };
  }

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
  funrunQuota: number;
  medalStock: number;
}): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdminDb();
  if (!admin) return { ok: false, error: "Sesi habis. Silakan login ulang." };

  const quota = Math.floor(Number(input.funrunQuota));
  const stock = Math.floor(Number(input.medalStock));

  if (Number.isNaN(quota) || quota < 1 || quota > 999) {
    return { ok: false, error: "Kuota Fun Run harus antara 1 sampai 999." };
  }
  if (Number.isNaN(stock) || stock < 0 || stock > 5000) {
    return { ok: false, error: "Stok medali tidak valid." };
  }

  const { error } = await admin
    .from("settings")
    .update({ funrun_quota: quota, medal_stock: stock })
    .eq("id", true);

  if (error) {
    return { ok: false, error: "Gagal menyimpan pengaturan kuota." };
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
