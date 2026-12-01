"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_TEAM_COUNT,
  buildBracketStructure,
  getBracketMeta,
  getPodium,
  getRoundLabel,
} from "@/lib/bracket";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { MatchRow } from "@/lib/supabase/types";

interface Props {
  competitionId: number;
  competitionName: string;
  initialMatches: MatchRow[];
}

function makePlaceholderMatches(competitionId: number): MatchRow[] {
  return buildBracketStructure(
    competitionId,
    DEFAULT_TEAM_COUNT,
    (key) => `placeholder-${competitionId}-${key}`
  ).map((m) => ({ ...m, updated_at: "" }));
}

function GoldenBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="Golden Ticket: lolos langsung ke Babak Kedua"
      className={`inline-flex shrink-0 items-center gap-1 rounded bg-amber-300 font-extrabold uppercase tracking-wide text-navy ${
        compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]"
      }`}
    >
      <svg
        width="10"
        height="10"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
      </svg>
      Golden Ticket
    </span>
  );
}

function TeamRow({
  label,
  score,
  isWinner,
  isGolden,
  isLoser,
  compact = false,
}: {
  label: string | null;
  score: number | null;
  isWinner: boolean;
  isGolden: boolean;
  isLoser: boolean;
  compact?: boolean;
}) {
  const filled = Boolean(label);

  return (
    <div
      className={`flex overflow-hidden rounded-md border transition-opacity ${
        compact ? "min-h-9" : "min-h-11"
      } ${
        isWinner
          ? "border-navy ring-1 ring-navy/25"
          : isGolden
            ? "border-amber-400"
            : "border-orange-950/15"
      } ${isLoser ? "opacity-60" : ""}`}
    >
      {/* Blok skor hijau zaitun ala poster referensi */}
      <div
        className={`flex shrink-0 items-center justify-center font-display font-extrabold text-white ${
          compact ? "w-9 text-base" : "w-11 text-xl"
        } ${isWinner ? "bg-[#435b24]" : "bg-[#5a7336]"}`}
      >
        {score !== null ? score : "-"}
      </div>

      {/* Blok nama tim oranye Sorazie */}
      <div
        className={`flex min-w-0 flex-1 items-center justify-between gap-2 px-3 ${
          filled
            ? isWinner
              ? "bg-[#e35d14] text-white"
              : "bg-[#f27a24] text-white"
            : "bg-[#f6ead9] text-ink-muted"
        }`}
      >
        <span
          className={`truncate uppercase tracking-wide ${
            compact ? "text-xs" : "text-sm"
          } ${
            filled
              ? "font-extrabold text-white"
              : "font-semibold italic text-ink-muted/80"
          }`}
        >
          {label ?? (isGolden ? "Slot Golden Ticket" : "Menunggu tim")}
        </span>
        {isGolden && <GoldenBadge compact={compact} />}
      </div>
    </div>
  );
}

function MatchCard({
  match,
  label,
  compact = false,
}: {
  match: MatchRow;
  label?: string;
  compact?: boolean;
}) {
  const aWon = match.winner === "a";
  const bWon = match.winner === "b";

  return (
    <div className={compact ? "w-[228px]" : "w-full"}>
      {!compact && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            {label}
          </span>
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-bold ${
              match.status === "berlangsung"
                ? "bg-orange-100 text-brand"
                : match.status === "selesai"
                  ? "bg-green-100 text-green-900"
                  : "bg-surface-alt text-ink-muted"
            }`}
          >
            {match.status === "berlangsung"
              ? "Berlangsung"
              : match.status === "selesai"
                ? "Selesai"
                : "Menunggu"}
          </span>
        </div>
      )}

      {compact && match.status === "berlangsung" && (
        <div className="mb-1 flex justify-end">
          <span className="inline-flex items-center gap-1 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-bright" />
            Live
          </span>
        </div>
      )}

      <div className={compact ? "space-y-1" : "space-y-1.5"}>
        <TeamRow
          label={match.slot_a}
          score={match.score_a}
          isWinner={aWon}
          isGolden={match.golden_a}
          isLoser={bWon}
          compact={compact}
        />
        <TeamRow
          label={match.slot_b}
          score={match.score_b}
          isWinner={bWon}
          isGolden={match.golden_b}
          isLoser={aWon}
          compact={compact}
        />
      </div>
    </div>
  );
}

export function RealtimeBracket({
  competitionId,
  competitionName,
  initialMatches,
}: Props) {
  const [dbMatches, setDbMatches] = useState<MatchRow[]>(initialMatches);
  const [mobileView, setMobileView] = useState<"rounds" | "tree">("rounds");
  const [liveState, setLiveState] = useState<"idle" | "live" | "offline">(() =>
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ? "idle"
      : "offline"
  );

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`bracket-${competitionId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matches",
          filter: `competition_id=eq.${competitionId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as MatchRow;
            setDbMatches((prev) => {
              if (prev.some((m) => m.id === row.id)) return prev;
              return [...prev, row].sort(
                (a, b) => a.round - b.round || a.position - b.position
              );
            });
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as MatchRow;
            setDbMatches((prev) =>
              prev.map((m) => (m.id === row.id ? row : m))
            );
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id: string };
            setDbMatches((prev) => prev.filter((m) => m.id !== oldRow.id));
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setLiveState("live");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [competitionId]);

  const isPlaceholder = dbMatches.length === 0;
  const matches = useMemo(
    () => (isPlaceholder ? makePlaceholderMatches(competitionId) : dbMatches),
    [isPlaceholder, competitionId, dbMatches]
  );

  const meta = useMemo(() => getBracketMeta(matches), [matches]);
  const hasGolden = meta.goldenCount > 0;
  const podium = useMemo(() => getPodium(matches), [matches]);

  const mainMatches = useMemo(
    () => matches.filter((m) => !m.is_third_place),
    [matches]
  );
  const thirdPlaceMatch = useMemo(
    () => matches.find((m) => m.is_third_place) ?? null,
    [matches]
  );

  // Cari tim penerima Golden Ticket untuk ditampilkan ringkas di tab Babak Pertama mobile
  const goldenTeams = useMemo(() => {
    const list: (string | null)[] = [];
    for (const m of mainMatches) {
      if (m.golden_a) list.push(m.slot_a);
      if (m.golden_b) list.push(m.slot_b);
    }
    return list;
  }, [mainMatches]);

  const rounds = useMemo(() => {
    const list: { round: number; label: string; shortLabel: string; items: MatchRow[] }[] = [];
    for (let r = 1; r <= meta.rounds; r++) {
      const full = getRoundLabel(r, meta.rounds, hasGolden);
      const short =
        r === 1 && hasGolden
          ? "Babak 1"
          : r === 2 && meta.rounds === 4
            ? "Babak 2"
            : full;
      list.push({
        round: r,
        label: full,
        shortLabel: short,
        items: mainMatches
          .filter((m) => m.round === r)
          .sort((a, b) => a.position - b.position),
      });
    }
    return list;
  }, [mainMatches, meta.rounds, hasGolden]);

  const [activeRound, setActiveRound] = useState<number>(1);
  const safeActiveRound =
    activeRound >= 1 && activeRound <= meta.rounds ? activeRound : 1;

  const activeRoundObj = rounds.find((r) => r.round === safeActiveRound);

  // Tinggi pohon bagan penuh (15 tim -> 8 slot di kolom 1 x 96px = 768px)
  const r1Slots = meta.size / 2;
  const treeHeightPx = Math.max(320, r1Slots * 96);

  return (
    <div className="space-y-4">
      {/* Bar info + toggle mode mobile */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border-warm bg-card px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted">
          <span className="font-bold text-navy">
            15 Tim · 1 Golden Ticket
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className={`h-2 w-2 rounded-full ${
                liveState === "live"
                  ? "bg-green-600"
                  : liveState === "offline"
                    ? "bg-slate-400"
                    : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
            {liveState === "live"
              ? "Update otomatis"
              : liveState === "offline"
                ? "Pratinjau"
                : "Menyambungkan..."}
          </span>
        </div>

        {/* Switch mode khusus HP/tablet */}
        <div className="flex rounded-lg border border-border-warm bg-surface p-0.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileView("rounds")}
            className={`min-h-8 rounded-md px-3 text-xs font-bold transition-colors ${
              mobileView === "rounds"
                ? "bg-navy text-white"
                : "text-ink-muted"
            }`}
          >
            Per Babak
          </button>
          <button
            type="button"
            onClick={() => setMobileView("tree")}
            className={`min-h-8 rounded-md px-3 text-xs font-bold transition-colors ${
              mobileView === "tree" ? "bg-navy text-white" : "text-ink-muted"
            }`}
          >
            Bagan Penuh
          </button>
        </div>
      </div>

      {/* Podium Juara (muncul begitu ada pemenang Final / Juara 3) */}
      {(podium.champion || podium.runnerUp || podium.thirdPlace) && (
        <div className="grid gap-2.5 rounded-2xl bg-navy p-4 text-white sm:grid-cols-3 sm:p-5">
          <div className="rounded-xl bg-navy-soft p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Juara 1
            </p>
            <p className="font-display mt-0.5 text-2xl font-extrabold">
              {podium.champion ?? "Menunggu Final"}
            </p>
          </div>
          <div className="rounded-xl bg-navy-soft p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Juara 2
            </p>
            <p className="font-display mt-0.5 text-2xl font-extrabold">
              {podium.runnerUp ?? "Menunggu Final"}
            </p>
          </div>
          <div className="rounded-xl bg-navy-soft p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-300">
              Juara 3
            </p>
            <p className="font-display mt-0.5 text-2xl font-extrabold">
              {podium.thirdPlace ?? "Menunggu Juara 3"}
            </p>
          </div>
        </div>
      )}

      {/* MODE 1 (Mobile Default): Tab per Babak yang rapi dan mudah dibaca di HP */}
      <div className={mobileView === "rounds" ? "lg:hidden" : "hidden"}>
        <div
          role="tablist"
          aria-label="Pilih babak pertandingan"
          className="grid grid-cols-4 gap-1.5 rounded-xl border border-border-warm bg-surface-alt p-1"
        >
          {rounds.map((r) => (
            <button
              key={r.round}
              type="button"
              role="tab"
              aria-selected={safeActiveRound === r.round}
              onClick={() => setActiveRound(r.round)}
              className={`min-h-11 rounded-lg px-2 text-xs font-extrabold transition-colors ${
                safeActiveRound === r.round
                  ? "bg-navy text-white shadow-2xs"
                  : "text-ink-muted hover:text-navy"
              }`}
            >
              {r.shortLabel}
            </button>
          ))}
        </div>

        {activeRoundObj && (
          <div className="mt-4 space-y-3">
            <div className="flex items-baseline justify-between px-0.5">
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-navy">
                {activeRoundObj.label}
              </h2>
              <span className="text-xs font-semibold text-ink-muted">
                {activeRoundObj.items.length} Partai
              </span>
            </div>

            {activeRoundObj.items.map((m, idx) => (
              <div
                key={m.id}
                className="rounded-xl border border-border-warm bg-card p-3.5 shadow-2xs"
              >
                <MatchCard
                  match={m}
                  label={
                    safeActiveRound === meta.rounds
                      ? "Final"
                      : `Partai ${idx + 1}`
                  }
                />
              </div>
            ))}

            {/* Info Golden Ticket di bagian bawah Babak Pertama */}
            {safeActiveRound === 1 && goldenTeams.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <GoldenBadge />
                  <span className="text-[11px] font-semibold text-amber-900">
                    Langsung ke Babak Kedua
                  </span>
                </div>
                <p className="mt-2 font-display text-2xl font-extrabold uppercase text-navy">
                  {goldenTeams[0] ?? "Belum ditentukan panitia"}
                </p>
              </div>
            )}

            {/* Penentuan Juara 3 di tab Final */}
            {safeActiveRound === meta.rounds && thirdPlaceMatch && (
              <div className="rounded-xl border border-amber-300 bg-card p-3.5 shadow-2xs">
                <MatchCard match={thirdPlaceMatch} label="Penentuan Juara 3" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODE 2: Bagan Penuh dengan Garis Penghubung (selalu tampil di Desktop, opsi geser di Mobile) */}
      <div
        className={`${
          mobileView === "tree" ? "block" : "hidden lg:block"
        } overflow-x-auto rounded-2xl border border-border-warm bg-[#faf4ea] p-4 sm:p-6`}
      >
        <p className="mb-3 text-xs font-medium text-ink-muted lg:hidden">
          Geser ke kanan untuk melihat seluruh bagan {competitionName} sampai
          Final dan Juara 3.
        </p>

        <div className="flex min-w-max items-stretch">
          {rounds.map((r, roundIdx) => {
            const totalSlots = meta.size / 2 ** r.round;
            const slotHeight = treeHeightPx / totalSlots;
            const byPos = new Map(r.items.map((m) => [m.position, m]));
            const isLastRound = roundIdx === rounds.length - 1;

            return (
              <div key={r.round} className="flex shrink-0">
                <div className="w-[228px]">
                  <div className="flex h-11 items-end justify-center pb-2">
                    <h3 className="text-center font-display text-lg font-extrabold uppercase leading-none tracking-wide text-navy">
                      {r.label}
                    </h3>
                  </div>

                  <div
                    className="relative"
                    style={{ height: `${treeHeightPx}px` }}
                  >
                    {Array.from({ length: totalSlots }, (_, idx) => {
                      const pos = idx + 1;
                      const match = byPos.get(pos);
                      const top = idx * slotHeight;

                      if (!match) return null;

                      return (
                        <div
                          key={match.id}
                          style={{
                            top: `${top}px`,
                            height: `${slotHeight}px`,
                          }}
                          className="absolute inset-x-0 flex items-center"
                        >
                          <MatchCard match={match} compact />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Garis penghubung ke babak berikutnya */}
                {!isLastRound && (
                  <div className="w-8 shrink-0 pt-11">
                    <div
                      className="relative"
                      style={{ height: `${treeHeightPx}px` }}
                    >
                      {Array.from({ length: totalSlots / 2 }, (_, pairIdx) => {
                        const pairTop = pairIdx * slotHeight * 2;
                        const pairHeight = slotHeight * 2;
                        const topMatch = byPos.get(pairIdx * 2 + 1);
                        const botMatch = byPos.get(pairIdx * 2 + 2);

                        return (
                          <div
                            key={`conn-${pairIdx}`}
                            style={{
                              top: `${pairTop}px`,
                              height: `${pairHeight}px`,
                            }}
                            className="absolute inset-x-0"
                          >
                            {topMatch && (
                              <div
                                className="absolute left-0 right-1/2 border-t-2 border-navy/55"
                                style={{ top: "25%" }}
                              />
                            )}
                            {botMatch && (
                              <div
                                className="absolute left-0 right-1/2 border-t-2 border-navy/55"
                                style={{ top: "75%" }}
                              />
                            )}
                            {topMatch && botMatch && (
                              <div
                                className="absolute left-1/2 border-l-2 border-navy/55"
                                style={{ top: "25%", height: "50%" }}
                              />
                            )}
                            {!topMatch && botMatch && (
                              <div
                                className="absolute left-1/2 border-l-2 border-navy/55"
                                style={{ top: "50%", height: "25%" }}
                              />
                            )}
                            {topMatch && !botMatch && (
                              <div
                                className="absolute left-1/2 border-l-2 border-navy/55"
                                style={{ top: "25%", height: "25%" }}
                              />
                            )}
                            <div
                              className="absolute left-1/2 right-0 border-t-2 border-navy/55"
                              style={{ top: "50%" }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Kolom Juara 1 & Penentuan Juara 3 di kanan */}
          <div className="ml-6 flex w-[232px] shrink-0 flex-col justify-center gap-6 pt-11">
            <div className="rounded-xl border-2 border-amber-400 bg-white p-3.5 text-center shadow-xs">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                Juara 1
              </p>
              <div className="mt-2 rounded-md bg-[#f27a24] px-3 py-2 text-sm font-extrabold uppercase text-white">
                {podium.champion ?? "Menunggu Final"}
              </div>
              {podium.runnerUp && (
                <p className="mt-2 text-xs font-semibold text-ink-muted">
                  Juara 2:{" "}
                  <strong className="text-navy">{podium.runnerUp}</strong>
                </p>
              )}
            </div>

            {thirdPlaceMatch && (
              <div className="rounded-xl border border-border-warm bg-white p-3.5 shadow-xs">
                <p className="mb-2 text-center font-display text-base font-extrabold uppercase tracking-wide text-navy">
                  Penentuan Juara 3
                </p>
                <MatchCard match={thirdPlaceMatch} compact />
                <div className="mt-3 border-t border-border-warm pt-2.5 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                    Juara 3
                  </p>
                  <div className="mt-1 rounded-md bg-navy px-3 py-1.5 text-xs font-extrabold uppercase text-white">
                    {podium.thirdPlace ?? "Menunggu Pertandingan"}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
