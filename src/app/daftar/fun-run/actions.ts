"use server";

import { revalidatePath, updateTag } from "next/cache";
import {
  FUNRUN_CLOSE_LABEL,
  FUNRUN_STATUS_OPTIONS,
  isFunrunDeadlinePassed,
  isStaffFunrunStatus,
} from "@/lib/constants";
import {
  consumeRateLimit,
  getClientIp,
  validatePersonName,
  verifyFormSubmissionGuard,
} from "@/lib/security";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { FunrunStatus, MedalType, PaymentStatus } from "@/lib/supabase/types";

export interface FunrunActionResult {
  ok: boolean;
  error?: string;
  data?: {
    code: string;
    bib_number: number;
    full_name: string;
    status: FunrunStatus;
    class_name: string | null;
    medal: MedalType;
    payment_status: PaymentStatus;
  };
}

export async function registerFunrunAction(
  _prev: FunrunActionResult | null,
  formData: FormData
): Promise<FunrunActionResult> {
  const status = String(formData.get("status") ?? "") as FunrunStatus;

  if (isFunrunDeadlinePassed() && !isStaffFunrunStatus(status)) {
    return {
      ok: false,
      error: `Pendaftaran Fun Run untuk Siswa/siswi telah otomatis ditutup pada ${FUNRUN_CLOSE_LABEL}. Pendaftaran saat ini hanya diperpanjang khusus untuk Guru dan TU.`,
    };
  }

  const guard = verifyFormSubmissionGuard(formData);
  if (!guard.ok) {
    return { ok: false, error: guard.error };
  }

  const ip = await getClientIp();
  const rl = await consumeRateLimit("funrun_register", ip, 5, 10 * 60);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Terlalu banyak percobaan pendaftaran dari perangkat ini. Coba lagi dalam ${rl.retryAfterSec} detik.`,
    };
  }

  const fullName = String(formData.get("full_name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const rawClassId = String(formData.get("class_id") ?? "").trim();
  const wantMedal = String(formData.get("want_medal") ?? "no") === "yes";
  const ready5km = formData.get("ready_5km") === "on";
  const readyPace9 = formData.get("ready_pace9") === "on";
  const readySchedule = formData.get("ready_schedule") === "on";
  const agreeTerms = formData.get("agree_terms") === "on";
  const hasMedicalHistory =
    String(formData.get("has_medical_history") ?? "no") === "yes";
  const medicalHistoryNote = String(formData.get("medical_history_note") ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 150);

  const nameCheck = validatePersonName(fullName);
  if (!nameCheck.ok) {
    return { ok: false, error: nameCheck.error };
  }

  if (!ready5km || !readyPace9 || !readySchedule) {
    return {
      ok: false,
      error:
        "Harap centang seluruh pernyataan kesiapan Fun Run (5 km, pace 9/km, dan hadir pukul 06.00).",
    };
  }

  if (!agreeTerms) {
    return {
      ok: false,
      error:
        "Harap centang persetujuan syarat & ketentuan pendaftaran Fun Run terlebih dahulu.",
    };
  }

  if (hasMedicalHistory && medicalHistoryNote.length < 2) {
    return {
      ok: false,
      error:
        "Tuliskan keterangan singkat riwayat penyakit kamu agar panitia & tim medis dapat mengantisipasi.",
    };
  }

  const statusMeta = FUNRUN_STATUS_OPTIONS.find((s) => s.value === status);
  if (!statusMeta) {
    return { ok: false, error: "Pilih status peserta yang valid." };
  }

  const classId = statusMeta.needsClass ? Number(rawClassId) : null;
  if (statusMeta.needsClass && (!classId || Number.isNaN(classId))) {
    return { ok: false, error: "Pilih kelas terlebih dahulu." };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return {
      ok: false,
      error:
        "Database Supabase belum dihubungkan. Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY di .env.local terlebih dahulu.",
    };
  }

  let className: string | null = null;
  if (classId) {
    const { data: cls } = await admin
      .from("classes")
      .select("name")
      .eq("id", classId)
      .single();
    if (!cls) {
      return { ok: false, error: "Kelas yang dipilih tidak ditemukan." };
    }
    className = cls.name;
  }

  const { data, error } = await admin.rpc("register_funrun", {
    p_full_name: fullName,
    p_status: status,
    p_class_id: classId,
    p_want_medal: wantMedal,
    p_ready_5km: ready5km,
    p_ready_pace9: readyPace9,
    p_has_medical_history: hasMedicalHistory,
    p_medical_history_note: hasMedicalHistory ? medicalHistoryNote : null,
    p_ready_schedule: readySchedule,
  });

  if (error) {
    const msg = error.message || "";
    if (msg.includes("FUNRUN_CLOSED")) {
      return { ok: false, error: "Pendaftaran Fun Run sedang ditutup." };
    }
    if (msg.includes("TERMS_REQUIRED")) {
      return {
        ok: false,
        error:
          "Harap centang seluruh pernyataan kesiapan Fun Run terlebih dahulu.",
      };
    }
    if (msg.includes("CLASS_REP_FULL")) {
      return {
        ok: false,
        error: `Kuota 4 perwakilan medali gratis untuk kelas ${className} sudah penuh. Kamu tetap bisa mendaftar melalui kuota terbuka dengan memilih status Siswa/siswi.`,
      };
    }
    if (msg.includes("OPEN_QUOTA_FULL")) {
      return {
        ok: false,
        error:
          "Mohon maaf, kuota terbuka untuk warga SMKN 1 Cianjur sudah penuh. Slot yang tersisa khusus untuk 4 perwakilan wajib per kelas.",
      };
    }
    if (msg.includes("FUNRUN_FULL")) {
      return { ok: false, error: "Mohon maaf, kuota peserta Fun Run sudah penuh." };
    }
    if (msg.includes("funrun_core_role_per_class")) {
      return {
        ok: false,
        error: `Status "${statusMeta.label}" untuk kelas ${className} sudah terdaftar. Jika ingin mendaftar sebagai peserta tambahan, pilih status Siswa/siswi.`,
      };
    }
    if (msg.includes("funrun_no_duplicate")) {
      return {
        ok: false,
        error:
          "Nama kamu sudah terdaftar di kelas ini. Cek nomor dada kamu di halaman Cek Status.",
      };
    }
    return {
      ok: false,
      error: "Pendaftaran gagal diproses. Silakan coba lagi beberapa saat.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return { ok: false, error: "Gagal mendapatkan nomor dada. Silakan coba lagi." };
  }

  updateTag("funrun-stats");
  revalidatePath("/");
  revalidatePath("/daftar/fun-run");

  return {
    ok: true,
    data: {
      code: row.code,
      bib_number: row.bib_number,
      full_name: fullName,
      status,
      class_name: className,
      medal: row.medal,
      payment_status: row.payment_status,
    },
  };
}
