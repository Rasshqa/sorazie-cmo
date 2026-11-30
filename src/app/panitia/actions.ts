"use server";

import { revalidatePath } from "next/cache";
import { getStaffSession } from "@/lib/auth";
import { buildSingleEliminationBracket } from "@/lib/bracket";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { MatchStatus } from "@/lib/supabase/types";

function canManageCompetition(
  role: "admin" | "panitia",
  competitionIds: number[],
  targetCompId: number
) {
  return role === "admin" || competitionIds.includes(targetCompId);
}

export async function generateBracketAction(competitionId: number): Promise<{
  ok: boolean;
  error?: string;
}> {
  const session = await getStaffSession();
  if (!session) return { ok: false, error: "Sesi habis. Silakan login ulang." };

  if (
    !canManageCompetition(
      session.staff.role,
      session.staff.competition_ids,
      competitionId
    )
  ) {
    return { ok: false, error: "Kamu tidak punya akses untuk cabang lomba ini." };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return { ok: false, error: "Service role key Supabase belum diisi." };

  const { data: comp } = await admin
    .from("competitions")
    .select("slug, kind")
    .eq("id", competitionId)
    .single();

  if (!comp || comp.kind !== "team") {
    return { ok: false, error: "Cabang lomba tim tidak ditemukan." };
  }

  const { data: teams } = await admin
    .from("teams")
    .select("id")
    .eq("competition_id", competitionId)
    .neq("status", "ditolak");

  if (!teams || teams.length < 2) {
    return {
      ok: false,
      error: "Minimal 2 tim terdaftar (tidak ditolak) untuk membuat bagan.",
    };
  }

  const generated = buildSingleEliminationBracket(
    competitionId,
    teams.map((t) => t.id)
  );

  // Hapus bagan lama lalu masukkan bagan baru
  const { error: delErr } = await admin
    .from("matches")
    .delete()
    .eq("competition_id", competitionId);

  if (delErr) {
    return { ok: false, error: "Gagal menghapus bagan lama." };
  }

  // Insert 2 tahap: pertama tanpa FK self-reference (next_match_id, loser_next_match_id),
  // lalu update FK-nya agar tidak terbentur urutan constraint FK.
  const baseRows = generated.map((m) => ({
    ...m,
    next_match_id: null,
    loser_next_match_id: null,
  }));

  const { error: insErr } = await admin.from("matches").insert(baseRows);
  if (insErr) {
    return { ok: false, error: `Gagal membuat bagan: ${insErr.message}` };
  }

  for (const m of generated) {
    if (m.next_match_id || m.loser_next_match_id) {
      await admin
        .from("matches")
        .update({
          next_match_id: m.next_match_id,
          loser_next_match_id: m.loser_next_match_id,
        })
        .eq("id", m.id);
    }
  }

  revalidatePath(`/bagan/${comp.slug}`);
  revalidatePath("/panitia");
  return { ok: true };
}

export async function updateMatchAction(input: {
  matchId: string;
  scoreA: number | null;
  scoreB: number | null;
  status: MatchStatus;
  winnerId: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await getStaffSession();
  if (!session) return { ok: false, error: "Sesi habis. Silakan login ulang." };

  const admin = createAdminSupabaseClient();
  if (!admin) return { ok: false, error: "Service role key Supabase belum diisi." };

  const { data: match, error: mErr } = await admin
    .from("matches")
    .select("*")
    .eq("id", input.matchId)
    .single();

  if (mErr || !match) {
    return { ok: false, error: "Pertandingan tidak ditemukan." };
  }

  if (
    !canManageCompetition(
      session.staff.role,
      session.staff.competition_ids,
      match.competition_id
    )
  ) {
    return { ok: false, error: "Kamu tidak punya akses untuk cabang lomba ini." };
  }

  if (
    input.winnerId &&
    input.winnerId !== match.team_a &&
    input.winnerId !== match.team_b
  ) {
    return { ok: false, error: "Pemenang harus salah satu tim di partai ini." };
  }

  const finalStatus: MatchStatus = input.winnerId ? "selesai" : input.status;

  const { error: updErr } = await admin
    .from("matches")
    .update({
      score_a: input.scoreA,
      score_b: input.scoreB,
      status: finalStatus,
      winner: input.winnerId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", match.id);

  if (updErr) {
    return { ok: false, error: "Gagal menyimpan skor pertandingan." };
  }

  // Majukan pemenang ke match berikutnya
  if (match.next_match_id && match.next_slot) {
    const col = match.next_slot === "a" ? "team_a" : "team_b";
    await admin
      .from("matches")
      .update({
        [col]: input.winnerId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", match.next_match_id);
  }

  // Kirim tim kalah dari semifinal ke pertandingan perebutan juara 3
  if (match.loser_next_match_id && match.loser_next_slot) {
    const loserId =
      input.winnerId && match.team_a && match.team_b
        ? input.winnerId === match.team_a
          ? match.team_b
          : match.team_a
        : null;
    const col = match.loser_next_slot === "a" ? "team_a" : "team_b";
    await admin
      .from("matches")
      .update({
        [col]: loserId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", match.loser_next_match_id);
  }

  const { data: comp } = await admin
    .from("competitions")
    .select("slug")
    .eq("id", match.competition_id)
    .single();

  if (comp?.slug) {
    revalidatePath(`/bagan/${comp.slug}`);
  }
  revalidatePath("/panitia");
  return { ok: true };
}
