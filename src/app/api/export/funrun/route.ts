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

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Database belum dikonfigurasi" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const rawFilter = (searchParams.get("filter") ?? "semua").trim();
  const rawClassId = (searchParams.get("classId") ?? "semua").trim();

  const allowedFilters = new Set([
    "semua",
    "menunggu",
    "lunas",
    "berbayar",
    "tanpa",
    "gratis",
    "riwayat",
    "belum-konfirmasi",
    "sudah-konfirmasi",
  ]);
  const filter = allowedFilters.has(rawFilter) ? rawFilter : "semua";

  // Ambil data secara bertahap per 1000 baris agar tetap lengkap meski peserta > 1000
  const allRows: Record<string, unknown>[] = [];
  const batchSize = 1000;
  for (let offset = 0; offset < 20000; offset += batchSize) {
    let query = admin
      .from("funrun_participants")
      .select("*, classes(name)");

    if (rawClassId === "panitia") {
      query = query.eq("status", "panitia");
    } else if (rawClassId === "non-kelas") {
      query = query.is("class_id", null).neq("status", "panitia");
    } else if (/^\d+$/.test(rawClassId)) {
      query = query.eq("class_id", Number(rawClassId));
    }

    if (filter === "menunggu") {
      query = query.eq("medal", "berbayar").eq("payment_status", "menunggu");
    } else if (filter === "lunas") {
      query = query.eq("medal", "berbayar").eq("payment_status", "lunas");
    } else if (filter === "berbayar") {
      query = query.eq("medal", "berbayar");
    } else if (filter === "tanpa") {
      query = query.eq("medal", "tanpa");
    } else if (filter === "gratis") {
      query = query.eq("medal", "gratis");
    } else if (filter === "riwayat") {
      query = query.eq("has_medical_history", true);
    } else if (filter === "belum-konfirmasi") {
      query = query.is("terms_confirmed_at", null);
    } else if (filter === "sudah-konfirmasi") {
      query = query.not("terms_confirmed_at", "is", null);
    }

    const { data, error } = await query
      .order("bib_number", { ascending: true })
      .range(offset, offset + batchSize - 1);

    if (error) {
      return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
    }
    if (!data || data.length === 0) break;
    allRows.push(...(data as Record<string, unknown>[]));
    if (data.length < batchSize) break;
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

  const rows = allRows.map((rec) => {
    const cls = rec.classes as unknown as { name: string } | null;
    const confirmed = Boolean(rec.terms_confirmed_at);
    const hasMed = Boolean(rec.has_medical_history);
    const medNote =
      typeof rec.medical_history_note === "string"
        ? rec.medical_history_note
        : "";
    return [
      formatBibNumber(
        Number(rec.bib_number),
        typeof rec.custom_bib === "string" ? rec.custom_bib : null
      ),
      rec.code,
      rec.full_name,
      FUNRUN_STATUS_LABEL[rec.status as FunrunStatus] ?? rec.status,
      cls?.name ?? "-",
      rec.medal,
      rec.payment_status,
      confirmed ? "Ya" : "Belum",
      hasMed ? `Ada: ${medNote || "-"}` : confirmed ? "Tidak ada" : "-",
      rec.created_at,
    ]
      .map(csvCell)
      .join(",");
  });

  // BOM UTF-8 supaya Excel membaca karakter dengan rapi
  const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");

  const suffix = filter === "semua" ? "" : `-${filter}`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rekap-funrun-sorazie${suffix}.csv"`,
      "Cache-Control": "no-store, private",
    },
  });
}
