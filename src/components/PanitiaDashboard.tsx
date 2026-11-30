"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { getRoundLabel } from "@/lib/bracket";
import type {
  Competition,
  MatchRow,
  MatchStatus,
  TeamPublic,
} from "@/lib/supabase/types";
import {
  generateBracketAction,
  updateMatchAction,
} from "@/app/panitia/actions";

interface Props {
  competitions: Competition[];
  matchesByComp: Record<number, MatchRow[]>;
  teamsByComp: Record<number, TeamPublic[]>;
}

function MatchEditorRow({
  match,
  teamMap,
  title,
  onSaved,
}: {
  match: MatchRow;
  teamMap: Map<string, TeamPublic>;
  title: string;
  onSaved: () => void;
}) {
  const [scoreA, setScoreA] = useState<string>(
    match.score_a !== null ? String(match.score_a) : ""
  );
  const [scoreB, setScoreB] = useState<string>(
    match.score_b !== null ? String(match.score_b) : ""
  );
  const [status, setStatus] = useState<MatchStatus>(match.status);
  const [winner, setWinner] = useState<string>(match.winner ?? "");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const teamA = match.team_a ? teamMap.get(match.team_a) : null;
  const teamB = match.team_b ? teamMap.get(match.team_b) : null;

  function handleSave() {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateMatchAction({
        matchId: match.id,
        scoreA: scoreA === "" ? null : Number(scoreA),
        scoreB: scoreB === "" ? null : Number(scoreB),
        status,
        winnerId: winner || null,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Gagal menyimpan.");
      } else {
        setFeedback("Tersimpan & terkirim realtime.");
        onSaved();
      }
    });
  }

  return (
    <div className="rounded-xl border border-border-warm bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-warm pb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-brand">
          {title}
        </span>
        {match.is_bye ? (
          <span className="text-xs font-semibold text-ink-muted">
            Otomatis Bye
          </span>
        ) : (
          <select
            aria-label={`Status ${title}`}
            value={status}
            onChange={(e) => setStatus(e.target.value as MatchStatus)}
            className="min-h-9 rounded-lg border border-border-warm bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="menunggu">Menunggu</option>
            <option value="berlangsung">Berlangsung</option>
            <option value="selesai">Selesai</option>
          </select>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface p-2.5">
          <span className="truncate text-sm font-semibold text-navy">
            {teamA?.label ?? "Menunggu tim"}
          </span>
          <input
            type="number"
            min={0}
            aria-label={`Skor ${teamA?.label ?? "Tim A"}`}
            value={scoreA}
            onChange={(e) => setScoreA(e.target.value)}
            disabled={match.is_bye || !teamA}
            placeholder="0"
            className="h-10 w-16 rounded-lg border border-border-warm bg-card px-2 text-center text-base font-bold text-navy disabled:opacity-50"
          />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface p-2.5">
          <span className="truncate text-sm font-semibold text-navy">
            {teamB?.label ?? (match.is_bye ? "BYE" : "Menunggu tim")}
          </span>
          <input
            type="number"
            min={0}
            aria-label={`Skor ${teamB?.label ?? "Tim B"}`}
            value={scoreB}
            onChange={(e) => setScoreB(e.target.value)}
            disabled={match.is_bye || !teamB}
            placeholder="0"
            className="h-10 w-16 rounded-lg border border-border-warm bg-card px-2 text-center text-base font-bold text-navy disabled:opacity-50"
          />
        </div>
      </div>

      {!match.is_bye && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <select
            aria-label={`Pemenang ${title}`}
            value={winner}
            onChange={(e) => setWinner(e.target.value)}
            disabled={!teamA || !teamB}
            className="min-h-10 flex-1 rounded-lg border border-border-warm bg-surface px-3 text-sm text-navy disabled:opacity-50"
          >
            <option value="">Belum ada pemenang</option>
            {teamA && <option value={teamA.id}>Pemenang: {teamA.label}</option>}
            {teamB && <option value={teamB.id}>Pemenang: {teamB.label}</option>}
          </select>

          <button
            type="button"
            onClick={handleSave}
            disabled={pending}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-navy px-4 text-sm font-bold text-white hover:bg-navy-soft disabled:opacity-60"
          >
            {pending ? "Menyimpan..." : "Simpan Skor"}
          </button>
        </div>
      )}

      {feedback && (
        <p className="mt-2 text-xs font-semibold text-brand">{feedback}</p>
      )}
    </div>
  );
}

export function PanitiaDashboard({
  competitions,
  matchesByComp,
  teamsByComp,
}: Props) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<number>(
    competitions[0]?.id ?? 0
  );
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedComp = competitions.find((c) => c.id === selectedId);
  const matches = useMemo(
    () => matchesByComp[selectedId] ?? [],
    [matchesByComp, selectedId]
  );
  const teams = useMemo(
    () => teamsByComp[selectedId] ?? [],
    [teamsByComp, selectedId]
  );

  const teamMap = useMemo(() => {
    const m = new Map<string, TeamPublic>();
    for (const t of teams) m.set(t.id, t);
    return m;
  }, [teams]);

  const totalRounds = useMemo(
    () =>
      matches
        .filter((m) => !m.is_third_place)
        .reduce((max, m) => Math.max(max, m.round), 0),
    [matches]
  );

  function handleGenerate() {
    if (!selectedComp) return;
    if (
      matches.length > 0 &&
      !window.confirm(
        `Bagan ${selectedComp.name} sudah ada. Buat ulang bagan acak dan reset semua skor?`
      )
    ) {
      return;
    }
    setMsg(null);
    startTransition(async () => {
      const res = await generateBracketAction(selectedComp.id);
      if (!res.ok) {
        setMsg(res.error ?? "Gagal membuat bagan.");
      } else {
        setMsg("Bagan acak baru berhasil dibuat.");
        router.refresh();
      }
    });
  }

  if (competitions.length === 0) {
    return (
      <div className="rounded-2xl border border-border-warm bg-card p-6 text-sm text-ink-muted">
        Akun panitia kamu belum ditugaskan ke cabang lomba tim mana pun. Hubungi
        admin untuk menambahkan ID cabang lomba di tabel <code>staff</code>.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pilih cabang lomba */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {competitions.map((comp) => (
          <button
            key={comp.id}
            type="button"
            onClick={() => {
              setSelectedId(comp.id);
              setMsg(null);
            }}
            className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-bold transition-colors ${
              comp.id === selectedId
                ? "bg-navy text-white"
                : "border border-border-warm bg-card text-ink hover:border-navy"
            }`}
          >
            {comp.name}
          </button>
        ))}
      </div>

      {selectedComp && (
        <>
          <div className="flex flex-col gap-4 rounded-2xl border border-border-warm bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                {selectedComp.name}
              </h2>
              <p className="text-sm text-ink-muted">
                {teams.length} tim siap bertanding | {matches.length} partai di
                bagan
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/bagan/${selectedComp.slug}`}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-warm bg-surface px-4 text-sm font-semibold text-navy hover:border-navy"
              >
                Lihat Halaman Publik
              </Link>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={pending}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-bold text-white hover:bg-brand-bright disabled:opacity-60"
              >
                {pending
                  ? "Membuat Bagan..."
                  : matches.length > 0
                    ? "Buat Ulang Bagan Acak"
                    : "Generate Bagan Acak"}
              </button>
            </div>
          </div>

          {msg && (
            <div
              role="status"
              className="rounded-xl border border-border-warm bg-brand-soft px-4 py-3 text-sm font-semibold text-navy"
            >
              {msg}
            </div>
          )}

          {matches.length === 0 ? (
            <div className="rounded-2xl border border-border-warm bg-card p-8 text-center text-sm text-ink-muted">
              Belum ada bagan untuk {selectedComp.name}. Klik{" "}
              <strong>Generate Bagan Acak</strong> setelah minimal 2 tim
              terdaftar.
            </div>
          ) : (
            <div className="space-y-6">
              {Array.from({ length: totalRounds }, (_, i) => i + 1).map(
                (round) => {
                  const roundMatches = matches.filter(
                    (m) => !m.is_third_place && m.round === round
                  );
                  return (
                    <section key={round} className="space-y-3">
                      <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy">
                        {getRoundLabel(round, totalRounds)}
                      </h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        {roundMatches.map((m) => (
                          <MatchEditorRow
                            key={m.id}
                            match={m}
                            teamMap={teamMap}
                            title={
                              round === totalRounds
                                ? "Final"
                                : `Partai #${m.position}`
                            }
                            onSaved={() => router.refresh()}
                          />
                        ))}
                      </div>
                    </section>
                  );
                }
              )}

              {matches
                .filter((m) => m.is_third_place)
                .map((m) => (
                  <section key={m.id} className="space-y-3">
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy">
                      Perebutan Juara 3
                    </h3>
                    <div className="max-w-lg">
                      <MatchEditorRow
                        match={m}
                        teamMap={teamMap}
                        title="Perebutan Juara 3"
                        onSaved={() => router.refresh()}
                      />
                    </div>
                  </section>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
