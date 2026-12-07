"use server";

import { revalidatePath } from "next/cache";
import { consumeRateLimit, getClientIp } from "@/lib/security";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { FunrunStatus, MedalType, PaymentStatus, TeamStatus } from "@/lib/supabase/types";

export interface CekFunrunItem {
  code: string;
  bib_number: number;
  custom_bib?: string | null;
  full_name: string;
  status: FunrunStatus;
  class_name: string | null;
  medal: MedalType;
  payment_status: PaymentStatus;
  has_medical_history: boolean;
  medical_history_note: string | null;
  terms_confirmed_at: string | null;
}

export interface CekStatusResult {
  ok: boolean;
  error?: string;
  funrun?: CekFunrunItem[];
  teams?: {
    code: string;
    competition_slug: string;
    competition_name: string;
    grade: string;
    jurusan: string;
    status: TeamStatus;
    member_count: number;
  }[];
}

export interface UpdateFunrunConfirmationResult {
  ok: boolean;
  error?: string;
  updated?: {
    medal: MedalType;
    payment_status: PaymentStatus;
    has_medical_history: boolean;
    medical_history_note: string | null;
    terms_confirmed_at: string;
  };
}

export async function cekStatusAction(
  _prev: CekStatusResult | null,
  formData: FormData
): Promise<CekStatusResult> {
  const ip = await getClientIp();
  const rl = await consumeRateLimit("cek_status", ip, 25, 5 * 60);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Terlalu banyak pencarian. Coba lagi dalam ${rl.retryAfterSec} detik.`,
    };
  }

  const query = String(formData.get("query") ?? "")
    .trim()
    .slice(0, 80);
  if (query.length < 3) {
    return {
      ok: false,
      error: "Masukkan minimal 3 karakter (kode pendaftaran atau nama lengkap).",
    };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return {
      ok: false,
      error: "Database Supabase belum terhubung di .env.local.",
    };
  }

  const upper = query.toUpperCase();
  const isHexCode = /^[A-F0-9]{8}$/.test(upper);
  const safeName = query.replace(/[%_\\]/g, "");

  // Gunakan query terpisah yang terparameterisasi (hindari interpolasi string di .or())
  const [frByCode, frByName, teamRes] = await Promise.all([
    isHexCode
      ? admin
          .from("funrun_participants")
          .select("*, classes(name)")
          .eq("code", upper)
          .limit(1)
      : Promise.resolve({ data: [] }),
    safeName.length >= 3
      ? admin
          .from("funrun_participants")
          .select("*, classes(name)")
          .ilike("full_name", `%${safeName}%`)
          .limit(10)
      : Promise.resolve({ data: [] }),
    isHexCode
      ? admin
          .from("teams")
          .select("code, grade, jurusan, status, members, competitions(slug, name)")
          .eq("code", upper)
          .limit(5)
      : Promise.resolve({ data: [] }),
  ]);

  const seenCodes = new Set<string>();
  const frRows = [...(frByCode.data ?? []), ...(frByName.data ?? [])].filter(
    (r) => {
      if (seenCodes.has(r.code)) return false;
      seenCodes.add(r.code);
      return true;
    }
  );
  const teamRows = teamRes.data ?? [];

  const funrun: CekFunrunItem[] = (frRows ?? []).map((r) => {
    const cls = r.classes as unknown as { name: string } | null;
    const rec = r as Record<string, unknown>;
    return {
      code: r.code,
      bib_number: r.bib_number,
      custom_bib:
        typeof rec.custom_bib === "string" ? rec.custom_bib : null,
      full_name: r.full_name,
      status: r.status as FunrunStatus,
      class_name: cls?.name ?? null,
      medal: r.medal as MedalType,
      payment_status: r.payment_status as PaymentStatus,
      has_medical_history: Boolean(rec.has_medical_history),
      medical_history_note:
        typeof rec.medical_history_note === "string"
          ? rec.medical_history_note
          : null,
      terms_confirmed_at:
        typeof rec.terms_confirmed_at === "string"
          ? rec.terms_confirmed_at
          : null,
    };
  });

  const teams = (teamRows ?? []).map((t) => {
    const comp = t.competitions as unknown as {
      slug: string;
      name: string;
    } | null;
    const members = Array.isArray(t.members) ? t.members : [];
    return {
      code: t.code,
      competition_slug: comp?.slug ?? "",
      competition_name: comp?.name ?? "Lomba Tim",
      grade: t.grade,
      jurusan: t.jurusan,
      status: t.status as TeamStatus,
      member_count: members.length,
    };
  });

  return { ok: true, funrun, teams };
}

export async function updateFunrunConfirmationAction(
  formData: FormData
): Promise<UpdateFunrunConfirmationResult> {
  const ip = await getClientIp();
  const rl = await consumeRateLimit("cek_update", ip, 10, 5 * 60);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Terlalu banyak permintaan pembaruan. Coba lagi dalam ${rl.retryAfterSec} detik.`,
    };
  }

  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();
  if (!/^[A-F0-9]{8}$/.test(code)) {
    return { ok: false, error: "Kode pendaftaran tidak valid." };
  }

  const ready5km = formData.get("ready_5km") === "on";
  const readyPace9 = formData.get("ready_pace9") === "on";
  const readySchedule = formData.get("ready_schedule") === "on";
  const hasMedicalHistory =
    String(formData.get("has_medical_history") ?? "no") === "yes";
  const medicalHistoryNote = String(formData.get("medical_history_note") ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 150);
  const medalChoice = String(formData.get("medal_choice") ?? "keep");

  if (!ready5km || !readyPace9 || !readySchedule) {
    return {
      ok: false,
      error:
        "Harap centang seluruh pernyataan kesiapan Fun Run (5 km, pace 9/km, dan hadir pukul 06.00).",
    };
  }

  if (hasMedicalHistory && medicalHistoryNote.length < 2) {
    return {
      ok: false,
      error: "Tuliskan keterangan singkat riwayat penyakit kamu.",
    };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { ok: false, error: "Database Supabase belum terhubung." };
  }

  const { data: existing, error: fetchErr } = await admin
    .from("funrun_participants")
    .select("id, medal, payment_status")
    .eq("code", code)
    .single();

  if (fetchErr || !existing) {
    return { ok: false, error: "Data peserta tidak ditemukan." };
  }

  let nextMedal = existing.medal as MedalType;
  let nextPayment = existing.payment_status as PaymentStatus;

  if (existing.payment_status !== "lunas") {
    if (medalChoice === "berbayar") {
      nextMedal = "berbayar";
      nextPayment = "menunggu";
    } else if (medalChoice === "tanpa") {
      nextMedal = "tanpa";
      nextPayment = "tidak_perlu";
    }
  }

  const confirmedAt = new Date().toISOString();
  const noteVal = hasMedicalHistory ? medicalHistoryNote : null;

  const { error: updateErr } = await admin
    .from("funrun_participants")
    .update({
      medal: nextMedal,
      payment_status: nextPayment,
      ready_5km: true,
      ready_pace9: true,
      ready_schedule: true,
      has_medical_history: hasMedicalHistory,
      medical_history_note: noteVal,
      terms_confirmed_at: confirmedAt,
    })
    .eq("id", existing.id);

  if (updateErr) {
    return {
      ok: false,
      error:
        "Gagal menyimpan konfirmasi. Pastikan migrasi database 0004 sudah dijalankan.",
    };
  }

  revalidatePath("/ziebazoka");

  return {
    ok: true,
    updated: {
      medal: nextMedal,
      payment_status: nextPayment,
      has_medical_history: hasMedicalHistory,
      medical_history_note: noteVal,
      terms_confirmed_at: confirmedAt,
    },
  };
}
