import crypto from "node:crypto";

export interface GeneratedMatch {
  id: string;
  competition_id: number;
  round: number;
  position: number;
  is_third_place: boolean;
  team_a: string | null;
  team_b: string | null;
  score_a: number | null;
  score_b: number | null;
  winner: string | null;
  is_bye: boolean;
  status: "menunggu" | "berlangsung" | "selesai";
  next_match_id: string | null;
  next_slot: "a" | "b" | null;
  loser_next_match_id: string | null;
  loser_next_slot: "a" | "b" | null;
}

/**
 * Mengacak urutan tim dengan Fisher-Yates lalu membangun bagan sistem gugur.
 * Jika jumlah tim >= 4, otomatis membuat pertandingan perebutan juara 3
 * yang menerima tim kalah dari kedua semifinal.
 */
export function buildSingleEliminationBracket(
  competitionId: number,
  teamIds: string[]
): GeneratedMatch[] {
  if (teamIds.length < 2) {
    throw new Error("Minimal 2 tim untuk membuat bagan.");
  }

  // Acak urutan tim
  const shuffled = [...teamIds];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Cari pangkat 2 terdekat >= jumlah tim
  let size = 2;
  while (size < shuffled.length) size *= 2;
  const totalRounds = Math.log2(size);

  // Buat kerangka match per ronde (ronde 1 .. totalRounds)
  const rounds: GeneratedMatch[][] = [];
  for (let r = 1; r <= totalRounds; r++) {
    const count = size / Math.pow(2, r);
    const list: GeneratedMatch[] = [];
    for (let pos = 1; pos <= count; pos++) {
      list.push({
        id: crypto.randomUUID(),
        competition_id: competitionId,
        round: r,
        position: pos,
        is_third_place: false,
        team_a: null,
        team_b: null,
        score_a: null,
        score_b: null,
        winner: null,
        is_bye: false,
        status: "menunggu",
        next_match_id: null,
        next_slot: null,
        loser_next_match_id: null,
        loser_next_slot: null,
      });
    }
    rounds.push(list);
  }

  // Hubungkan next_match_id antar ronde
  for (let r = 0; r < totalRounds - 1; r++) {
    const current = rounds[r];
    const next = rounds[r + 1];
    for (let i = 0; i < current.length; i++) {
      const target = next[Math.floor(i / 2)];
      current[i].next_match_id = target.id;
      current[i].next_slot = i % 2 === 0 ? "a" : "b";
    }
  }

  // Perebutan juara 3 (jika ada semifinal, yaitu totalRounds >= 2)
  let thirdPlaceMatch: GeneratedMatch | null = null;
  if (totalRounds >= 2) {
    thirdPlaceMatch = {
      id: crypto.randomUUID(),
      competition_id: competitionId,
      round: totalRounds,
      position: 2,
      is_third_place: true,
      team_a: null,
      team_b: null,
      score_a: null,
      score_b: null,
      winner: null,
      is_bye: false,
      status: "menunggu",
      next_match_id: null,
      next_slot: null,
      loser_next_match_id: null,
      loser_next_slot: null,
    };

    const semis = rounds[totalRounds - 2];
    if (semis.length === 2) {
      semis[0].loser_next_match_id = thirdPlaceMatch.id;
      semis[0].loser_next_slot = "a";
      semis[1].loser_next_match_id = thirdPlaceMatch.id;
      semis[1].loser_next_slot = "b";
    }
  }

  // Sebar bye secara merata di ronde 1 agar tidak ada match kosong (null vs null)
  const firstRound = rounds[0];
  const byeCount = size - shuffled.length;
  let teamIdx = 0;

  for (let i = 0; i < firstRound.length; i++) {
    const match = firstRound[i];
    if (i < byeCount) {
      // Dapat bye: hanya team_a terisi, otomatis menang ke babak berikutnya
      const teamId = shuffled[teamIdx++];
      match.team_a = teamId;
      match.team_b = null;
      match.is_bye = true;
      match.winner = teamId;
      match.status = "selesai";

      if (match.next_match_id && match.next_slot) {
        const nextMatch = rounds[1]?.find((m) => m.id === match.next_match_id);
        if (nextMatch) {
          if (match.next_slot === "a") nextMatch.team_a = teamId;
          else nextMatch.team_b = teamId;
        }
      }
    } else {
      match.team_a = shuffled[teamIdx++] ?? null;
      match.team_b = shuffled[teamIdx++] ?? null;
    }
  }

  const all = rounds.flat();
  if (thirdPlaceMatch) all.push(thirdPlaceMatch);
  return all;
}

export function getRoundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return "Final";
  if (fromEnd === 1) return "Semifinal";
  if (fromEnd === 2) return "Perempat Final";
  if (fromEnd === 3) return "16 Besar";
  return `Babak ${round}`;
}
