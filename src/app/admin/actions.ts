"use server";

import { revalidatePath } from "next/cache";
import { getStaffSession } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { PaymentStatus, TeamStatus } from "@/lib/supabase/types";

async function requireAdmin() {
  const session = await getStaffSession();
  if (!session || session.staff.role !== "admin") {
    return null;
  }
  const admin = createAdminSupabaseClient();
  if (!admin) return null;
  return { session, admin };
}

export async function updateFunrunPaymentAction(
  participantId: string,
  paymentStatus: PaymentStatus
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Akses ditolak." };

  const { error } = await ctx.admin
    .from("funrun_participants")
    .update({ payment_status: paymentStatus })
    .eq("id", participantId);

  if (error) return { ok: false, error: "Gagal mengubah status pembayaran." };

  revalidatePath("/admin");
  return { ok: true };
}

export async function updateTeamStatusAction(
  teamId: string,
  status: TeamStatus
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Akses ditolak." };

  const { error } = await ctx.admin
    .from("teams")
    .update({ status })
    .eq("id", teamId);

  if (error) return { ok: false, error: "Gagal mengubah status tim." };

  revalidatePath("/admin");
  revalidatePath("/bagan");
  return { ok: true };
}

export async function toggleFunrunOpenAction(
  isOpen: boolean
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Akses ditolak." };

  const { error } = await ctx.admin
    .from("settings")
    .update({ funrun_open: isOpen })
    .eq("id", true);

  if (error) return { ok: false, error: "Gagal memperbarui status Fun Run." };

  revalidatePath("/");
  revalidatePath("/daftar/fun-run");
  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleCompetitionOpenAction(
  competitionId: number,
  isOpen: boolean
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Akses ditolak." };

  const { error } = await ctx.admin
    .from("competitions")
    .update({ is_open: isOpen })
    .eq("id", competitionId);

  if (error) return { ok: false, error: "Gagal memperbarui status lomba." };

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}
