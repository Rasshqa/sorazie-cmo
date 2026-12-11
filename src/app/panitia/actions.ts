"use server";

import crypto from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  DEFAULT_TEAM_COUNT,
  TEAM_LABELS,
  buildBracketStructure,
} from "@/lib/bracket";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import type { MatchStatus, Side } from "@/lib/supabase/types";

async function insertFreshBracket(
  competitionId: number,
  rows: ReturnType<typeof buildBracketStructure>
): Promise<{ ok: boolean; error?: string }> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { ok: false, error: "Service role key Supabase belum diisi." };
  }

  const { error: delErr } = await admin
    .from("matches")
    .delete()
    .eq("competition_id", competitionId);

  if (delErr) {
    return {
      ok: false,
      error: `Gagal menghapus bagan lama: ${delErr.message}`,
    };
  }

  const baseRows = rows.map((m) => ({
    ...m,
    next_match_id: null,
    loser_next_match_id: null,
  }));

  const { error: insErr } = await admin.from("matches").insert(baseRows);
  if (insErr) {
    if (
      insErr.message.includes("slot_a") ||
      insErr.message.includes("golden_a") ||
      insErr.message.includes("column")
    ) {
      return {
        ok: false,
        error:
          "Skema tabel matches belum diperbarui. Jalankan dulu supabase/migrations/0002_bracket_labels.sql di Supabase SQL Editor.",
      };
    }
    return { ok: false, error: `Gagal membuat bagan: ${insErr.message}` };
  }

  for (const m of rows) {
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

  const { data: comp } = await admin
    .from("competitions")
    .select("slug")
    .eq("id", competitionId)
    .single();

  updateTag("brackets");
  if (comp?.slug) {
    revalidatePath(`/bagan/${comp.slug}`);
  }
  revalidatePath("/bagan");
  revalidatePath("/ziebazoka");
  return { ok: true };
}

/**
 * Buat kerangka bagan kosong sesuai jumlah tim (default 15 tim -> 1 Golden Ticket).
 */
export async function initEmptyBracketAction(
  competitionId: number,
  teamCount: number = DEFAULT_TEAM_COUNT,
  goldenPosition?: number
): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesi habis. Silakan login ulang." };
  }

  const rows = buildBracketStructure(
    competitionId,
    teamCount,
    () => crypto.randomUUID(),
    goldenPosition ? [goldenPosition] : undefined
  );
  return insertFreshBracket(competitionId, rows);
}

/**
 * Acak tim ke dalam bagan. Panitia dapat menentukan tim Golden Ticket secara manual
 * (atau biarkan kosong untuk diacak juga) beserta posisi partainya di Babak Kedua.
 */
export async function shuffleBracketAction(input: {
  competitionId: number;
  teamLabels?: string[];
  goldenTeams?: string[];
  goldenPosition?: number;
}): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesi habis. Silakan login ulang." };
  }

  const uniqueTeams = Array.from(
    new Set(
      (input.teamLabels && input.teamLabels.length >= 2
        ? input.teamLabels
        : TEAM_LABELS
      )
        .map((t) => t.trim())
        .filter(Boolean)
    )
  );

  if (uniqueTeams.length < 2) {
    return { ok: false, error: "Minimal 2 tim untuk membuat bagan." };
  }

  const rows = buildBracketStructure(
    input.competitionId,
    uniqueTeams.length,
    () => crypto.randomUUID(),
    input.goldenPosition ? [input.goldenPosition] : undefined
  );

  // Pisahkan tim Golden Ticket yang dipilih panitia
  const chosenGolden = (input.goldenTeams ?? [])
    .map((t) => t.trim())
    .filter((t) => t && uniqueTeams.includes(t));

  const remaining = uniqueTeams.filter((t) => !chosenGolden.includes(t));

  // Acak sisa tim dengan Fisher-Yates
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }

  // Isi slot Golden Ticket lebih dulu
  let goldenIdx = 0;
  let remIdx = 0;

  for (const m of rows) {
    if (m.golden_a) {
      m.slot_a =
        goldenIdx < chosenGolden.length
          ? chosenGolden[goldenIdx++]
          : remaining[remIdx++] ?? null;
    }
    if (m.golden_b) {
      m.slot_b =
        goldenIdx < chosenGolden.length
          ? chosenGolden[goldenIdx++]
          : remaining[remIdx++] ?? null;
    }
  }

  // Isi slot Babak Pertama (entry_a / entry_b yang bukan golden)
  for (const m of rows) {
    if (m.entry_a && !m.golden_a) {
      m.slot_a = remaining[remIdx++] ?? null;
    }
    if (m.entry_b && !m.golden_b) {
      m.slot_b = remaining[remIdx++] ?? null;
    }
  }

  return insertFreshBracket(input.competitionId, rows);
}

/**
 * Ubah nama tim pada slot entry (Babak Pertama atau Golden Ticket).
 */
export async function updateMatchSlotAction(input: {
  matchId: string;
  side: Side;
  label: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesi habis. Silakan login ulang." };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return { ok: false, error: "Service role key Supabase belum diisi." };

  const cleanLabel = input.label ? input.label.trim() || null : null;
  const col = input.side === "a" ? "slot_a" : "slot_b";

  const { data: match, error: mErr } = await admin
    .from("matches")
    .select("*")
    .eq("id", input.matchId)
    .single();

  if (mErr || !match) {
    return { ok: false, error: "Pertandingan tidak ditemukan." };
  }

  const patch: Record<string, unknown> = {
    [col]: cleanLabel,
    updated_at: new Date().toISOString(),
  };

  // Jika tim yang sedang ditandai menang dihapus/diganti, perbarui juga slot di babak berikutnya
  const { error: updErr } = await admin
    .from("matches")
    .update(patch)
    .eq("id", match.id);

  if (updErr) {
    return { ok: false, error: "Gagal memperbarui tim di slot bagan." };
  }

  if (match.winner === input.side && match.next_match_id && match.next_slot) {
    const nextCol = match.next_slot === "a" ? "slot_a" : "slot_b";
    await admin
      .from("matches")
      .update({ [nextCol]: cleanLabel, updated_at: new Date().toISOString() })
      .eq("id", match.next_match_id);
  }

  if (
    match.winner &&
    match.winner !== input.side &&
    match.loser_next_match_id &&
    match.loser_next_slot
  ) {
    const loserCol = match.loser_next_slot === "a" ? "slot_a" : "slot_b";
    await admin
      .from("matches")
      .update({ [loserCol]: cleanLabel, updated_at: new Date().toISOString() })
      .eq("id", match.loser_next_match_id);
  }

  const { data: comp } = await admin
    .from("competitions")
    .select("slug")
    .eq("id", match.competition_id)
    .single();

  updateTag("brackets");
  if (comp?.slug) revalidatePath(`/bagan/${comp.slug}`);
  revalidatePath("/ziebazoka");
  return { ok: true };
}

/**
 * Simpan skor, status, dan pemenang ('a' | 'b' | null).
 * Otomatis memajukan pemenang ke babak berikutnya & mengirim tim kalah semifinal ke Juara 3.
 */
export async function updateMatchAction(input: {
  matchId: string;
  scoreA: number | null;
  scoreB: number | null;
  status: MatchStatus;
  winner: Side | null;
}): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesi habis. Silakan login ulang." };
  }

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

  const winnerLabel =
    input.winner === "a"
      ? match.slot_a
      : input.winner === "b"
        ? match.slot_b
        : null;

  if (input.winner && !winnerLabel) {
    return { ok: false, error: "Slot tim pemenang masih kosong." };
  }

  const loserLabel =
    input.winner === "a"
      ? match.slot_b
      : input.winner === "b"
        ? match.slot_a
        : null;

  const cleanScoreA =
    input.scoreA === null || Number.isNaN(Number(input.scoreA))
      ? null
      : Math.max(0, Math.min(999, Math.floor(Number(input.scoreA))));
  const cleanScoreB =
    input.scoreB === null || Number.isNaN(Number(input.scoreB))
      ? null
      : Math.max(0, Math.min(999, Math.floor(Number(input.scoreB))));

  const validStatus: MatchStatus =
    input.status === "berlangsung" || input.status === "selesai"
      ? input.status
      : "menunggu";
  const finalStatus: MatchStatus = input.winner ? "selesai" : validStatus;

  const { error: updErr } = await admin
    .from("matches")
    .update({
      score_a: cleanScoreA,
      score_b: cleanScoreB,
      status: finalStatus,
      winner: input.winner,
      updated_at: new Date().toISOString(),
    })
    .eq("id", match.id);

  if (updErr) {
    return { ok: false, error: "Gagal menyimpan skor pertandingan." };
  }

  // Majukan pemenang ke babak berikutnya
  if (match.next_match_id && match.next_slot) {
    const col = match.next_slot === "a" ? "slot_a" : "slot_b";
    await admin
      .from("matches")
      .update({
        [col]: winnerLabel,
        updated_at: new Date().toISOString(),
      })
      .eq("id", match.next_match_id);
  }

  // Kirim tim kalah dari semifinal ke pertandingan Penentuan Juara 3
  if (match.loser_next_match_id && match.loser_next_slot) {
    const col = match.loser_next_slot === "a" ? "slot_a" : "slot_b";
    await admin
      .from("matches")
      .update({
        [col]: loserLabel,
        updated_at: new Date().toISOString(),
      })
      .eq("id", match.loser_next_match_id);
  }

  const { data: comp } = await admin
    .from("competitions")
    .select("slug")
    .eq("id", match.competition_id)
    .single();

  updateTag("brackets");
  if (comp?.slug) {
    revalidatePath(`/bagan/${comp.slug}`);
  }
  revalidatePath("/ziebazoka");
  return { ok: true };
}

/**
 * Pindahkan posisi partai Golden Ticket pada bagan aktif tanpa mengacak ulang tim.
 */
export async function moveGoldenTicketAction(input: {
  competitionId: number;
  targetPosition: number;
}): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesi habis. Silakan login ulang." };
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { ok: false, error: "Service role key Supabase belum diisi." };
  }

  const { data: allMatches, error: fetchErr } = await admin
    .from("matches")
    .select("*")
    .eq("competition_id", input.competitionId);

  if (fetchErr || !allMatches || allMatches.length === 0) {
    return { ok: false, error: "Bagan belum dibuat." };
  }

  const r2Matches = allMatches.filter((m) => !m.is_third_place && m.round === 2);
  let oldMatch: (typeof allMatches)[number] | null = null;
  let oldSide: Side | null = null;

  for (const m of r2Matches) {
    if (m.golden_a) {
      oldMatch = m;
      oldSide = "a";
      break;
    }
    if (m.golden_b) {
      oldMatch = m;
      oldSide = "b";
      break;
    }
  }

  if (!oldMatch || !oldSide) {
    return { ok: false, error: "Bagan ini tidak memiliki slot Golden Ticket." };
  }

  const oldR1Pos = (oldMatch.position - 1) * 2 + (oldSide === "a" ? 1 : 2);
  if (oldR1Pos === input.targetPosition) {
    return { ok: true };
  }

  const targetR2Pos = Math.ceil(input.targetPosition / 2);
  const newSide: Side = input.targetPosition % 2 === 1 ? "a" : "b";
  const newMatch = r2Matches.find((m) => m.position === targetR2Pos);
  const r1Match = allMatches.find(
    (m) => !m.is_third_place && m.round === 1 && m.position === input.targetPosition
  );

  if (!newMatch || !r1Match) {
    return { ok: false, error: "Posisi tujuan Golden Ticket tidak valid." };
  }

  const now = new Date().toISOString();
  const goldenTeamLabel = oldSide === "a" ? oldMatch.slot_a : oldMatch.slot_b;
  const r1WinnerLabel =
    r1Match.winner === "a"
      ? r1Match.slot_a
      : r1Match.winner === "b"
        ? r1Match.slot_b
        : null;

  // 1. Pindahkan partai Babak 1 dari targetPosition ke oldR1Pos
  const { error: r1Err } = await admin
    .from("matches")
    .update({
      position: oldR1Pos,
      next_match_id: oldMatch.id,
      next_slot: oldSide,
      updated_at: now,
    })
    .eq("id", r1Match.id);

  if (r1Err) {
    return { ok: false, error: `Gagal memindahkan partai Babak 1: ${r1Err.message}` };
  }

  // 2. Perbarui slot Golden Ticket di Babak 2
  if (oldMatch.id === newMatch.id) {
    const patch =
      oldSide === "a"
        ? {
            golden_a: false,
            entry_a: false,
            slot_a: r1WinnerLabel,
            golden_b: true,
            entry_b: true,
            slot_b: goldenTeamLabel,
            updated_at: now,
          }
        : {
            golden_b: false,
            entry_b: false,
            slot_b: r1WinnerLabel,
            golden_a: true,
            entry_a: true,
            slot_a: goldenTeamLabel,
            updated_at: now,
          };
    const { error: r2Err } = await admin
      .from("matches")
      .update(patch)
      .eq("id", oldMatch.id);
    if (r2Err) {
      return { ok: false, error: `Gagal memperbarui Babak 2: ${r2Err.message}` };
    }
  } else {
    const oldPatch =
      oldSide === "a"
        ? { golden_a: false, entry_a: false, slot_a: r1WinnerLabel, updated_at: now }
        : { golden_b: false, entry_b: false, slot_b: r1WinnerLabel, updated_at: now };
    const newPatch =
      newSide === "a"
        ? { golden_a: true, entry_a: true, slot_a: goldenTeamLabel, updated_at: now }
        : { golden_b: true, entry_b: true, slot_b: goldenTeamLabel, updated_at: now };

    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      admin.from("matches").update(oldPatch).eq("id", oldMatch.id),
      admin.from("matches").update(newPatch).eq("id", newMatch.id),
    ]);
    if (e1 || e2) {
      return {
        ok: false,
        error: `Gagal memperbarui Babak 2: ${(e1 ?? e2)?.message}`,
      };
    }
  }

  const { data: comp } = await admin
    .from("competitions")
    .select("slug")
    .eq("id", input.competitionId)
    .single();

  updateTag("brackets");
  if (comp?.slug) {
    revalidatePath(`/bagan/${comp.slug}`);
  }
  revalidatePath("/bagan");
  revalidatePath("/ziebazoka");
  return { ok: true };
}
