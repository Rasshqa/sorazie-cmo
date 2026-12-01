"use server";

import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { FunrunStatus, MedalType, PaymentStatus, TeamStatus } from "@/lib/supabase/types";

export interface CekStatusResult {
  ok: boolean;
  error?: string;
  funrun?: {
    code: string;
    bib_number: number;
    full_name: string;
    status: FunrunStatus;
    class_name: string | null;
    medal: MedalType;
    payment_status: PaymentStatus;
  }[];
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

export async function cekStatusAction(
  _prev: CekStatusResult | null,
  formData: FormData
): Promise<CekStatusResult> {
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
          .select("code, bib_number, full_name, status, medal, payment_status, classes(name)")
          .eq("code", upper)
          .limit(1)
      : Promise.resolve({ data: [] }),
    safeName.length >= 3
      ? admin
          .from("funrun_participants")
          .select("code, bib_number, full_name, status, medal, payment_status, classes(name)")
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

  const funrun = (frRows ?? []).map((r) => {
    const cls = r.classes as unknown as { name: string } | null;
    return {
      code: r.code,
      bib_number: r.bib_number,
      full_name: r.full_name,
      status: r.status as FunrunStatus,
      class_name: cls?.name ?? null,
      medal: r.medal as MedalType,
      payment_status: r.payment_status as PaymentStatus,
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
