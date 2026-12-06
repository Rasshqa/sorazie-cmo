"use server";

import { revalidatePath, updateTag } from "next/cache";
import { GRADES, JURUSAN_LIST } from "@/lib/constants";
import {
  consumeRateLimit,
  getClientIp,
  validatePersonName,
  verifyFormSubmissionGuard,
} from "@/lib/security";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { Grade, TeamMember } from "@/lib/supabase/types";

export interface TeamActionResult {
  ok: boolean;
  error?: string;
  data?: {
    code: string;
    competition_name: string;
    grade: Grade;
    jurusan: string;
    member_count: number;
  };
}

export async function registerTeamAction(
  _prev: TeamActionResult | null,
  formData: FormData
): Promise<TeamActionResult> {
  const guard = verifyFormSubmissionGuard(formData);
  if (!guard.ok) {
    return { ok: false, error: guard.error };
  }

  const ip = await getClientIp();
  const rl = await consumeRateLimit("team_register", ip, 5, 10 * 60);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Terlalu banyak percobaan pendaftaran tim dari perangkat ini. Coba lagi dalam ${rl.retryAfterSec} detik.`,
    };
  }

  const slug = String(formData.get("slug") ?? "").trim();
  const grade = String(formData.get("grade") ?? "").trim() as Grade;
  const jurusan = String(formData.get("jurusan") ?? "").trim();
  const repName = String(formData.get("rep_name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const repPhone = String(formData.get("rep_phone") ?? "").replace(/\D/g, "");
  const rawMembers = String(formData.get("members_json") ?? "[]");
  const agreeTerms = formData.get("agree_terms") === "on";

  if (!agreeTerms) {
    return {
      ok: false,
      error:
        "Harap centang persetujuan syarat & ketentuan lomba terlebih dahulu.",
    };
  }

  if (!GRADES.includes(grade)) {
    return { ok: false, error: "Pilih angkatan (X, XI, atau XII)." };
  }
  if (!JURUSAN_LIST.some((j) => j.code === jurusan)) {
    return { ok: false, error: "Pilih jurusan yang valid." };
  }
  const repNameCheck = validatePersonName(repName);
  if (!repNameCheck.ok) {
    return { ok: false, error: `Nama perwakilan: ${repNameCheck.error}` };
  }
  if (repPhone.length < 9 || repPhone.length > 15) {
    return {
      ok: false,
      error: "Nomor WhatsApp perwakilan tidak valid (minimal 9 digit).",
    };
  }

  let members: TeamMember[];
  try {
    const parsed = JSON.parse(rawMembers);
    if (!Array.isArray(parsed)) throw new Error();
    members = parsed.map((m) => ({
      name: String(m?.name ?? "").trim().replace(/\s+/g, " "),
      class: String(m?.class ?? "").trim(),
      gender: m?.gender === "P" ? "P" : "L",
    }));
  } catch {
    return { ok: false, error: "Format data anggota tim tidak valid." };
  }

  if (members.length === 0) {
    return { ok: false, error: "Minimal harus ada 1 anggota tim." };
  }

  for (let i = 0; i < members.length; i++) {
    const memberNameCheck = validatePersonName(members[i].name);
    if (!memberNameCheck.ok) {
      return {
        ok: false,
        error: `Nama anggota ke-${i + 1}: ${memberNameCheck.error}`,
      };
    }
    if (!members[i].class) {
      return { ok: false, error: `Kelas anggota ke-${i + 1} belum dipilih.` };
    }
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return {
      ok: false,
      error:
        "Database Supabase belum dihubungkan di .env.local, sehingga form belum bisa menyimpan data.",
    };
  }

  const { data: comp, error: compErr } = await admin
    .from("competitions")
    .select("*")
    .eq("slug", slug)
    .single();

  if (compErr || !comp || comp.kind !== "team") {
    return { ok: false, error: "Cabang lomba tidak ditemukan." };
  }
  if (!comp.is_open) {
    return { ok: false, error: `Pendaftaran ${comp.name} sedang ditutup.` };
  }

  if (comp.min_members && members.length < comp.min_members) {
    return {
      ok: false,
      error: `${comp.name} membutuhkan minimal ${comp.min_members} anggota.`,
    };
  }
  if (comp.max_members && members.length > comp.max_members) {
    return {
      ok: false,
      error: `${comp.name} maksimal ${comp.max_members} anggota.`,
    };
  }

  if (comp.gender_rule === "putra" && members.some((m) => m.gender !== "L")) {
    return { ok: false, error: `${comp.name} khusus peserta putra.` };
  }
  if (comp.gender_rule === "putri" && members.some((m) => m.gender !== "P")) {
    return { ok: false, error: `${comp.name} khusus peserta putri.` };
  }
  if (comp.gender_rule === "campuran") {
    const hasL = members.some((m) => m.gender === "L");
    const hasP = members.some((m) => m.gender === "P");
    if (!hasL || !hasP) {
      return {
        ok: false,
        error: `${comp.name} wajib ganda campuran (1 putra dan 1 putri).`,
      };
    }
  }

  const { data: inserted, error: insertErr } = await admin
    .from("teams")
    .insert({
      competition_id: comp.id,
      grade,
      jurusan,
      rep_name: repName,
      rep_phone: repPhone,
      members,
    })
    .select("code")
    .single();

  if (insertErr) {
    if (insertErr.code === "23505") {
      return {
        ok: false,
        error: `Tim ${grade} ${jurusan} sudah terdaftar untuk ${comp.name}. Hubungi panitia jika ada perubahan anggota.`,
      };
    }
    return {
      ok: false,
      error: "Gagal menyimpan pendaftaran tim. Coba lagi beberapa saat.",
    };
  }

  updateTag("brackets");
  revalidatePath(`/bagan/${slug}`);
  revalidatePath("/ziebazoka");

  return {
    ok: true,
    data: {
      code: inserted.code,
      competition_name: comp.name,
      grade,
      jurusan,
      member_count: members.length,
    },
  };
}
