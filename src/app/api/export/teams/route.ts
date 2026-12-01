import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { TeamMember } from "@/lib/supabase/types";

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
    .from("teams")
    .select("code, grade, jurusan, rep_name, rep_phone, status, members, created_at, competitions(name)")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
  }

  const header = [
    "Cabang Lomba",
    "Kode",
    "Tim",
    "Perwakilan",
    "No WA Perwakilan",
    "Status",
    "Jumlah Anggota",
    "Daftar Anggota",
    "Waktu Daftar",
  ];

  const rows = (data ?? []).map((t) => {
    const comp = t.competitions as unknown as { name: string } | null;
    const members = (Array.isArray(t.members) ? t.members : []) as TeamMember[];
    const membersStr = members
      .map((m) => `${m.name} (${m.class}, ${m.gender})`)
      .join("; ");
    return [
      comp?.name ?? "-",
      t.code,
      `${t.grade} ${t.jurusan}`,
      t.rep_name,
      t.rep_phone,
      t.status,
      members.length,
      membersStr,
      t.created_at,
    ]
      .map(csvCell)
      .join(",");
  });

  const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rekap-tim-sorazie.csv"',
      "Cache-Control": "no-store, private",
    },
  });
}
