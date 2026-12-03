import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { FUNRUN_STATUS_LABEL, formatBibNumber } from "@/lib/constants";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { FunrunStatus } from "@/lib/supabase/types";

function csvCell(val: unknown): string {
  let s = String(val ?? "");
  // Cegah CSV formula injection saat dibuka di Excel / Google Sheets
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Database belum dikonfigurasi" }, { status: 500 });
  }

  const { data, error } = await admin
    .from("funrun_participants")
    .select("*, classes(name)")
    .order("bib_number", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
  }

  const header = [
    "No Dada",
    "Kode",
    "Nama Lengkap",
    "Status",
    "Kelas",
    "Medali",
    "Status Pembayaran",
    "Konfirmasi 5km/Pace9/06.00",
    "Riwayat Penyakit",
    "Waktu Daftar",
  ];

  const rows = (data ?? []).map((r) => {
    const cls = r.classes as unknown as { name: string } | null;
    const rec = r as Record<string, unknown>;
    const confirmed = Boolean(rec.terms_confirmed_at);
    const hasMed = Boolean(rec.has_medical_history);
    const medNote =
      typeof rec.medical_history_note === "string"
        ? rec.medical_history_note
        : "";
    return [
      formatBibNumber(r.bib_number),
      r.code,
      r.full_name,
      FUNRUN_STATUS_LABEL[r.status as FunrunStatus] ?? r.status,
      cls?.name ?? "-",
      r.medal,
      r.payment_status,
      confirmed ? "Ya" : "Belum",
      hasMed ? `Ada: ${medNote || "-"}` : confirmed ? "Tidak ada" : "-",
      r.created_at,
    ]
      .map(csvCell)
      .join(",");
  });

  // BOM UTF-8 supaya Excel membaca karakter dengan rapi
  const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rekap-funrun-sorazie.csv"',
      "Cache-Control": "no-store, private",
    },
  });
}
