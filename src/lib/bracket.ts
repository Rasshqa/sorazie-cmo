import { GRADES, JURUSAN_LIST } from "./constants";
import type { MatchRow, Side } from "./supabase/types";

/** 15 label tim: angkatan x jurusan (contoh "XII PPLG"). */
export const TEAM_LABELS: string[] = GRADES.flatMap((g) =>
  JURUSAN_LIST.map((j) => `${g} ${j.code}`)
);

export const DEFAULT_TEAM_COUNT = TEAM_LABELS.length;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 32;

export type BracketMatchInput = Omit<MatchRow, "updated_at">;

export function bracketSizeFor(teamCount: number): number {
  let size = 2;
  while (size < teamCount) size *= 2;
  return size;
}

/**
 * Membangun kerangka bagan sistem gugur untuk `teamCount` tim.
 * Jika jumlah tim bukan pangkat 2, sisa slot menjadi Golden Ticket:
 * tim tersebut tidak bermain di babak pertama dan langsung masuk babak kedua.
 * Golden Ticket ditempatkan dari bawah bagan (seperti poster referensi).
 */
export function buildBracketStructure(
  competitionId: number,
  teamCount: number,
  makeId: (key: string) => string,
  goldenPositions?: number[]
): BracketMatchInput[] {
  const n = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Math.floor(teamCount)));
  const size = bracketSizeFor(n);
  const rounds = Math.log2(size);
  const r1Count = size / 2;
  const byes = size - n;

  // Urutan posisi babak pertama yang dijadikan golden ticket:
  // gunakan posisi pilihan panitia terlebih dahulu, lalu sisanya dari bawah bagan.
  const candidates: number[] = [];
  for (const pos of goldenPositions ?? []) {
    if (Number.isInteger(pos) && pos >= 1 && pos <= r1Count && !candidates.includes(pos)) {
      candidates.push(pos);
    }
  }
  for (let p = r1Count - 1; p >= 1; p -= 2) {
    if (!candidates.includes(p)) candidates.push(p);
  }
  for (let p = r1Count; p >= 2; p -= 2) {
    if (!candidates.includes(p)) candidates.push(p);
  }
  const byeSet = new Set(candidates.slice(0, byes));

  const blank = (
    round: number,
    position: number,
    isThird = false
  ): BracketMatchInput => ({
    id: makeId(isThird ? "third" : `r${round}p${position}`),
    competition_id: competitionId,
    round,
    position,
    is_third_place: isThird,
    slot_a: null,
    slot_b: null,
    entry_a: round === 1 && !isThird,
    entry_b: round === 1 && !isThird,
    golden_a: false,
    golden_b: false,
    score_a: null,
    score_b: null,
    winner: null,
    status: "menunggu",
    next_match_id: null,
    next_slot: null,
    loser_next_match_id: null,
    loser_next_slot: null,
  });

  const map = new Map<string, BracketMatchInput>();
  const key = (r: number, p: number) => `${r}-${p}`;

  for (let r = 1; r <= rounds; r++) {
    const count = size / 2 ** r;
    for (let p = 1; p <= count; p++) {
      if (r === 1 && byeSet.has(p)) continue;
      map.set(key(r, p), blank(r, p));
    }
  }

  for (let r = 1; r < rounds; r++) {
    const count = size / 2 ** r;
    for (let p = 1; p <= count; p++) {
      const target = map.get(key(r + 1, Math.ceil(p / 2)))!;
      const side: Side = p % 2 === 1 ? "a" : "b";
      const match = map.get(key(r, p));
      if (match) {
        match.next_match_id = target.id;
        match.next_slot = side;
      } else if (side === "a") {
        target.entry_a = true;
        target.golden_a = true;
      } else {
        target.entry_b = true;
        target.golden_b = true;
      }
    }
  }

  const all = [...map.values()];

  // Perebutan juara 3 hanya jika ada 2 semifinal yang benar-benar dimainkan
  if (n >= 4 && rounds >= 2) {
    const third = blank(rounds, 1, true);
    const semi1 = map.get(key(rounds - 1, 1));
    const semi2 = map.get(key(rounds - 1, 2));
    if (semi1 && semi2) {
      semi1.loser_next_match_id = third.id;
      semi1.loser_next_slot = "a";
      semi2.loser_next_match_id = third.id;
      semi2.loser_next_slot = "b";
      all.push(third);
    }
  }

  return all;
}

export interface BracketMeta {
  rounds: number;
  size: number;
  goldenCount: number;
}

export function getBracketMeta(matches: Pick<MatchRow, "round" | "is_third_place" | "golden_a" | "golden_b">[]): BracketMeta {
  const main = matches.filter((m) => !m.is_third_place);
  const rounds = main.reduce((max, m) => Math.max(max, m.round), 1);
  const goldenCount = matches.reduce(
    (sum, m) => sum + Number(m.golden_a) + Number(m.golden_b),
    0
  );
  return { rounds, size: 2 ** rounds, goldenCount };
}

const ROUND_NAMES = ["Pertama", "Kedua", "Ketiga", "Keempat", "Kelima"];

export function getRoundLabel(
  round: number,
  totalRounds: number,
  hasGolden = false
): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return "Final";
  if (fromEnd === 1) return "Semi Final";
  const base = `Babak ${ROUND_NAMES[round - 1] ?? round}`;
  return round === 1 && hasGolden ? `${base} (Kualifikasi)` : base;
}

export function slotOf(match: Pick<MatchRow, "slot_a" | "slot_b">, side: Side) {
  return side === "a" ? match.slot_a : match.slot_b;
}

export function getCurrentGoldenPosition(
  matches: Pick<MatchRow, "round" | "position" | "is_third_place" | "golden_a" | "golden_b">[]
): number | null {
  for (const m of matches) {
    if (m.is_third_place || m.round !== 2) continue;
    if (m.golden_a) return (m.position - 1) * 2 + 1;
    if (m.golden_b) return (m.position - 1) * 2 + 2;
  }
  return null;
}

export function getGoldenSlotOptions(teamCount = DEFAULT_TEAM_COUNT) {
  const size = bracketSizeFor(Math.max(MIN_TEAMS, teamCount));
  const r2Count = size / 4;
  const options: { position: number; label: string }[] = [];
  for (let p = 1; p <= r2Count; p++) {
    options.push({
      position: (p - 1) * 2 + 1,
      label: `Babak 2 · Partai ${p} (Atas)`,
    });
    options.push({
      position: (p - 1) * 2 + 2,
      label: `Babak 2 · Partai ${p} (Bawah)`,
    });
  }
  return options;
}

export function getPodium(matches: MatchRow[]) {
  const { rounds } = getBracketMeta(matches);
  const final = matches.find(
    (m) => !m.is_third_place && m.round === rounds && m.position === 1
  );
  const third = matches.find((m) => m.is_third_place);
  const champion = final?.winner ? slotOf(final, final.winner) : null;
  const runnerUp = final?.winner
    ? slotOf(final, final.winner === "a" ? "b" : "a")
    : null;
  const thirdPlace = third?.winner ? slotOf(third, third.winner) : null;
  return { champion, runnerUp, thirdPlace };
}
