"use client";

import { useEffect, useMemo, useState } from "react";
import { getRoundLabel } from "@/lib/bracket";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { MatchRow, TeamPublic } from "@/lib/supabase/types";

interface Props {
  competitionId: number;
  competitionName: string;
  initialMatches: MatchRow[];
  teams: TeamPublic[];
}

function MatchCard({
  match,
  teamMap,
  title,
}: {
  match: MatchRow;
  teamMap: Map<string, TeamPublic>;
  title?: string;
}) {
  const teamA = match.team_a ? teamMap.get(match.team_a) : null;
  const teamB = match.team_b ? teamMap.get(match.team_b) : null;

  const aWon = match.winner !== null && match.winner === match.team_a;
  const bWon = match.winner !== null && match.winner === match.team_b;

  const statusBadge =
    match.status === "berlangsung"
      ? { label: "Berlangsung", cls: "bg-orange-100 text-brand" }
      : match.status === "selesai"
        ? { label: match.is_bye ? "Bye" : "Selesai", cls: "bg-surface-alt text-ink-muted" }
        : { label: "Menunggu", cls: "bg-surface-alt text-ink-muted" };

  return (
    <div className="overflow-hidden rounded-xl border border-border-warm bg-card">
      <div className="flex items-center justify-between border-b border-border-warm bg-surface px-3.5 py-2 text-xs">
        <span className="font-bold text-ink-muted">
          {title ?? `Partai #${match.position}`}
        </span>
        <span className={`rounded px-2 py-0.5 font-bold ${statusBadge.cls}`}>
          {statusBadge.label}
        </span>
      </div>

      <div className="divide-y divide-border-warm">
        {/* Tim A */}
        <div
          className={`flex items-center justify-between gap-2 px-3.5 py-3 text-sm ${
            aWon ? "bg-brand-soft/60 font-bold text-navy" : "text-ink"
          }`}
        >
          <span className="truncate">
            {teamA ? teamA.label : match.is_bye ? "-" : "Menunggu pemenang"}
          </span>
          <span className="font-display min-w-7 text-right text-xl font-extrabold text-navy">
            {match.score_a ?? "-"}
          </span>
        </div>

        {/* Tim B */}
        <div
          className={`flex items-center justify-between gap-2 px-3.5 py-3 text-sm ${
            bWon ? "bg-brand-soft/60 font-bold text-navy" : "text-ink"
          }`}
        >
          <span className="truncate">
            {teamB ? teamB.label : match.is_bye ? "BYE" : "Menunggu pemenang"}
          </span>
          <span className="font-display min-w-7 text-right text-xl font-extrabold text-navy">
            {match.score_b ?? "-"}
          </span>
        </div>
      </div>
    </div>
  );
}

export function RealtimeBracket({
  competitionId,
  competitionName,
  initialMatches,
  teams,
}: Props) {
  const [matches, setMatches] = useState<MatchRow[]>(initialMatches);
  const [liveState, setLiveState] = useState<"idle" | "live" | "offline">(() =>
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ? "idle"
      : "offline"
  );

  const teamMap = useMemo(() => {
    const map = new Map<string, TeamPublic>();
    for (const t of teams) map.set(t.id, t);
    return map;
  }, [teams]);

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
            setMatches((prev) => {
              if (prev.some((m) => m.id === row.id)) return prev;
              return [...prev, row].sort(
                (a, b) => a.round - b.round || a.position - b.position
              );
            });
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as MatchRow;
            setMatches((prev) =>
              prev.map((m) => (m.id === row.id ? row : m))
            );
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id: string };
            setMatches((prev) => prev.filter((m) => m.id !== oldRow.id));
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

  const mainMatches = useMemo(
    () => matches.filter((m) => !m.is_third_place),
    [matches]
  );
  const thirdPlaceMatch = useMemo(
    () => matches.find((m) => m.is_third_place) ?? null,
    [matches]
  );

  const totalRounds = useMemo(
    () => mainMatches.reduce((max, m) => Math.max(max, m.round), 0),
    [mainMatches]
  );

  const rounds = useMemo(() => {
    const list: { round: number; label: string; items: MatchRow[] }[] = [];
    for (let r = 1; r <= totalRounds; r++) {
      list.push({
        round: r,
        label: getRoundLabel(r, totalRounds),
        items: mainMatches
          .filter((m) => m.round === r)
          .sort((a, b) => a.position - b.position),
      });
    }
    return list;
  }, [mainMatches, totalRounds]);

  const [activeRound, setActiveRound] = useState<number>(1);

  const finalMatch = rounds[rounds.length - 1]?.items[0] ?? null;
  const juara1 = finalMatch?.winner ? teamMap.get(finalMatch.winner) : null;
  const juara2 =
    finalMatch?.winner && finalMatch.team_a && finalMatch.team_b
      ? teamMap.get(
          finalMatch.winner === finalMatch.team_a
            ? finalMatch.team_b
            : finalMatch.team_a
        )
      : null;
  const juara3 = thirdPlaceMatch?.winner
    ? teamMap.get(thirdPlaceMatch.winner)
    : null;

  if (matches.length === 0) {
    return (
      <div className="rounded-2xl border border-border-warm bg-card p-8 text-center">
        <p className="font-display text-2xl font-extrabold uppercase text-navy">
          Bagan Belum Dibuat
        </p>
        <p className="mt-2 text-sm text-ink-muted">
          Panitia {competitionName} akan membuat bagan setelah pendaftaran tim
          selesai diverifikasi. Halaman ini otomatis terbarui begitu bagan
          tersedia.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status koneksi realtime */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span>Sistem gugur dengan perebutan juara 3</span>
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
            ? "Update otomatis aktif"
            : liveState === "offline"
              ? "Mode pratinjau"
              : "Menyambungkan realtime..."}
        </span>
      </div>

      {/* Podium jika sudah ada juara */}
      {(juara1 || juara3) && (
        <div className="grid gap-3 rounded-2xl bg-navy p-5 text-white sm:grid-cols-3">
          <div className="rounded-xl bg-navy-soft p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-300">
              Juara 1
            </p>
            <p className="font-display mt-1 text-2xl font-extrabold">
              {juara1?.label ?? "Menunggu Final"}
            </p>
          </div>
          <div className="rounded-xl bg-navy-soft p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Juara 2
            </p>
            <p className="font-display mt-1 text-2xl font-extrabold">
              {juara2?.label ?? "Menunggu Final"}
            </p>
          </div>
          <div className="rounded-xl bg-navy-soft p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Juara 3
            </p>
            <p className="font-display mt-1 text-2xl font-extrabold">
              {juara3?.label ?? "Menunggu Perebutan Juara 3"}
            </p>
          </div>
        </div>
      )}

      {/* Mobile: Tab per babak */}
      <div className="lg:hidden">
        <div
          role="tablist"
          aria-label="Pilih babak pertandingan"
          className="flex gap-2 overflow-x-auto pb-2"
        >
          {rounds.map((r) => (
            <button
              key={r.round}
              type="button"
              role="tab"
              aria-selected={activeRound === r.round}
              onClick={() => setActiveRound(r.round)}
              className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-bold transition-colors ${
                activeRound === r.round
                  ? "bg-navy text-white"
                  : "border border-border-warm bg-card text-ink"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {rounds
            .find((r) => r.round === activeRound)
            ?.items.map((m) => (
              <MatchCard
                key={m.id}
                match={m}
                teamMap={teamMap}
                title={
                  activeRound === totalRounds ? "Final" : `Partai #${m.position}`
                }
              />
            ))}

          {activeRound === totalRounds && thirdPlaceMatch && (
            <div className="pt-2">
              <MatchCard
                match={thirdPlaceMatch}
                teamMap={teamMap}
                title="Perebutan Juara 3"
              />
            </div>
          )}
        </div>
      </div>

      {/* Desktop: Kolom per babak berdampingan */}
      <div className="hidden overflow-x-auto pb-4 lg:block">
        <div className="flex min-w-max gap-6">
          {rounds.map((r) => (
            <div key={r.round} className="w-64 shrink-0 space-y-4">
              <h3 className="font-display border-b-2 border-navy pb-1.5 text-xl font-extrabold uppercase tracking-tight text-navy">
                {r.label}
              </h3>
              <div className="flex flex-col justify-around gap-4">
                {r.items.map((m) => (
                  <MatchCard
                    key={m.id}
                    match={m}
                    teamMap={teamMap}
                    title={
                      r.round === totalRounds
                        ? "Final"
                        : `Partai #${m.position}`
                    }
                  />
                ))}
                {r.round === totalRounds && thirdPlaceMatch && (
                  <div className="mt-4 border-t border-dashed border-border-warm pt-4">
                    <MatchCard
                      match={thirdPlaceMatch}
                      teamMap={teamMap}
                      title="Perebutan Juara 3"
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
