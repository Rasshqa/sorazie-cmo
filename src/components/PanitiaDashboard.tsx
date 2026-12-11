"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  DEFAULT_TEAM_COUNT,
  TEAM_LABELS,
  getBracketMeta,
  getCurrentGoldenPosition,
  getGoldenSlotOptions,
  getRoundLabel,
} from "@/lib/bracket";
import type {
  Competition,
  MatchRow,
  MatchStatus,
  Side,
} from "@/lib/supabase/types";
import {
  initEmptyBracketAction,
  moveGoldenTicketAction,
  shuffleBracketAction,
  updateMatchAction,
  updateMatchSlotAction,
} from "@/app/panitia/actions";

interface Props {
  competitions: Competition[];
  matchesByComp: Record<number, MatchRow[]>;
  registeredLabelsByComp?: Record<number, string[]>;
}

function MatchEditorCard({
  match,
  title,
  teamOptions,
  onChanged,
}: {
  match: MatchRow;
  title: string;
  teamOptions: string[];
  onChanged: () => void;
}) {
  const [slotA, setSlotA] = useState<string>(match.slot_a ?? "");
  const [slotB, setSlotB] = useState<string>(match.slot_b ?? "");
  const [scoreA, setScoreA] = useState<string>(
    match.score_a !== null ? String(match.score_a) : ""
  );
  const [scoreB, setScoreB] = useState<string>(
    match.score_b !== null ? String(match.score_b) : ""
  );
  const [status, setStatus] = useState<MatchStatus>(match.status);
  const [winner, setWinner] = useState<Side | null>(match.winner);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSlotChange(side: Side, value: string) {
    if (side === "a") setSlotA(value);
    else setSlotB(value);
    setFeedback(null);

    startTransition(async () => {
      const res = await updateMatchSlotAction({
        matchId: match.id,
        side,
        label: value || null,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Gagal mengubah tim.");
      } else {
        setFeedback("Tim diperbarui realtime.");
        onChanged();
      }
    });
  }

  function saveResult(nextWinner: Side | null, nextStatus?: MatchStatus) {
    const labelA = slotA || "Tim A";
    const labelB = slotB || "Tim B";
    const confirmMsg = nextWinner
      ? `Konfirmasi pemenang ${title}: "${
          nextWinner === "a" ? labelA : labelB
        }"? Pemenang akan otomatis masuk ke babak berikutnya.`
      : `Simpan skor ${title} (${labelA} ${scoreA || 0} - ${
          scoreB || 0
        } ${labelB}) secara realtime?`;

    if (!window.confirm(confirmMsg)) {
      return;
    }

    setFeedback(null);
    const resolvedStatus = nextWinner ? "selesai" : nextStatus ?? status;
    setWinner(nextWinner);
    setStatus(resolvedStatus);

    startTransition(async () => {
      const res = await updateMatchAction({
        matchId: match.id,
        scoreA: scoreA === "" ? null : Number(scoreA),
        scoreB: scoreB === "" ? null : Number(scoreB),
        status: resolvedStatus,
        winner: nextWinner,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Gagal menyimpan.");
      } else {
        setFeedback(
          nextWinner
            ? "Pemenang tersimpan & otomatis masuk babak berikutnya."
            : "Skor tersimpan realtime."
        );
        onChanged();
      }
    });
  }

  return (
    <div className="rounded-2xl border border-border-warm bg-card p-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-warm pb-2.5">
        <span className="text-xs font-extrabold uppercase tracking-wider text-brand">
          {title}
        </span>
        <select
          aria-label={`Status ${title}`}
          value={status}
          disabled={pending}
          onChange={(e) => setStatus(e.target.value as MatchStatus)}
          className="min-h-9 rounded-lg border border-border-warm bg-surface px-2.5 text-xs font-bold text-navy"
        >
          <option value="menunggu">Menunggu</option>
          <option value="berlangsung">Berlangsung</option>
          <option value="selesai">Selesai</option>
        </select>
      </div>

      {/* Dua slot tim + skor */}
      <div className="mt-3 space-y-2.5">
        {(
          [
            {
              side: "a" as Side,
              label: slotA,
              entry: match.entry_a,
              golden: match.golden_a,
              score: scoreA,
              setScore: setScoreA,
            },
            {
              side: "b" as Side,
              label: slotB,
              entry: match.entry_b,
              golden: match.golden_b,
              score: scoreB,
              setScore: setScoreB,
            },
          ] as const
        ).map((item) => {
          const isWin = winner === item.side;
          return (
            <div
              key={item.side}
              className={`rounded-xl border p-2.5 ${
                isWin
                  ? "border-navy bg-brand-soft/60"
                  : item.golden
                    ? "border-amber-300 bg-amber-50/50"
                    : "border-border-warm bg-surface"
              }`}
            >
              {item.golden && (
                <div className="mb-1.5 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                  <span>Golden Ticket (Skip Babak 1)</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                {item.entry ? (
                  <select
                    aria-label={`Pilih tim ${item.side.toUpperCase()} ${title}`}
                    value={item.label}
                    disabled={pending}
                    onChange={(e) => handleSlotChange(item.side, e.target.value)}
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-border-warm bg-card px-3 text-sm font-bold text-navy"
                  >
                    <option value="">-- Pilih Tim --</option>
                    {teamOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex min-h-11 min-w-0 flex-1 items-center rounded-lg bg-card/70 px-3 text-sm font-bold text-navy">
                    <span className="truncate">
                      {item.label || "Menunggu pemenang"}
                    </span>
                  </div>
                )}

                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-label={`Skor ${item.label || `Tim ${item.side.toUpperCase()}`}`}
                  value={item.score}
                  onChange={(e) => item.setScore(e.target.value)}
                  disabled={pending || !item.label}
                  placeholder="0"
                  className="h-11 w-16 shrink-0 rounded-lg border border-border-warm bg-card px-2 text-center font-display text-xl font-extrabold text-navy disabled:opacity-40"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tombol cepat pilih pemenang + simpan skor live */}
      <div className="mt-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={pending || !slotA}
            onClick={() => saveResult(winner === "a" ? null : "a")}
            className={`min-h-11 rounded-lg px-2.5 text-xs font-bold transition-colors disabled:opacity-40 ${
              winner === "a"
                ? "bg-navy text-white"
                : "border border-border-warm bg-surface text-navy hover:border-navy"
            }`}
          >
            {winner === "a"
              ? `Pemenang: ${slotA}`
              : slotA
                ? `Menang: ${slotA}`
                : "Tim A kosong"}
          </button>

          <button
            type="button"
            disabled={pending || !slotB}
            onClick={() => saveResult(winner === "b" ? null : "b")}
            className={`min-h-11 rounded-lg px-2.5 text-xs font-bold transition-colors disabled:opacity-40 ${
              winner === "b"
                ? "bg-navy text-white"
                : "border border-border-warm bg-surface text-navy hover:border-navy"
            }`}
          >
            {winner === "b"
              ? `Pemenang: ${slotB}`
              : slotB
                ? `Menang: ${slotB}`
                : "Tim B kosong"}
          </button>
        </div>

        <button
          type="button"
          disabled={pending}
          onClick={() => saveResult(winner, status)}
          className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-brand px-4 text-xs font-bold text-white hover:bg-brand-bright disabled:opacity-60"
        >
          {pending ? "Menyimpan..." : "Simpan Skor & Status Live"}
        </button>
      </div>

      {feedback && (
        <p className="mt-2 text-xs font-semibold text-brand">{feedback}</p>
      )}
    </div>
  );
}

export function PanitiaDashboard({
  competitions,
  matchesByComp,
  registeredLabelsByComp,
}: Props) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<number>(
    competitions[0]?.id ?? 0
  );
  const [goldenTeam, setGoldenTeam] = useState<string>("");
  const [goldenPosSelection, setGoldenPosSelection] = useState<number | null>(
    null
  );
  const [showSetup, setShowSetup] = useState<boolean>(false);
  const [activeRound, setActiveRound] = useState<number>(1);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedComp = competitions.find((c) => c.id === selectedId);
  const matches = useMemo(
    () => matchesByComp[selectedId] ?? [],
    [matchesByComp, selectedId]
  );

  const teamOptions = useMemo(() => {
    const reg = registeredLabelsByComp?.[selectedId] ?? [];
    return Array.from(new Set([...TEAM_LABELS, ...reg]));
  }, [registeredLabelsByComp, selectedId]);

  const meta = useMemo(() => getBracketMeta(matches), [matches]);
  const hasGolden = meta.goldenCount > 0;
  const currentGoldenPos = useMemo(
    () => getCurrentGoldenPosition(matches),
    [matches]
  );
  const goldenSlotOptions = useMemo(
    () => getGoldenSlotOptions(DEFAULT_TEAM_COUNT),
    []
  );
  const effectiveGoldenPos = goldenPosSelection ?? currentGoldenPos ?? 7;
  const safeRound =
    activeRound >= 1 && activeRound <= meta.rounds ? activeRound : 1;

  function handleInitEmpty() {
    if (!selectedComp) return;
    if (
      matches.length > 0 &&
      !window.confirm(
        `Kosongkan bagan ${selectedComp.name} (15 tim, 1 Golden Ticket)? Semua skor lama akan terhapus.`
      )
    ) {
      return;
    }
    setMsg(null);
    startTransition(async () => {
      const res = await initEmptyBracketAction(
        selectedComp.id,
        DEFAULT_TEAM_COUNT,
        effectiveGoldenPos
      );
      if (!res.ok) {
        setMsg(res.error ?? "Gagal membuat bagan kosong.");
      } else {
        setMsg("Bagan kosong 15 tim (7 partai Babak 1 + 1 Golden Ticket) siap diisi.");
        setShowSetup(false);
        setActiveRound(1);
        router.refresh();
      }
    });
  }

  function handleMoveGoldenPosition() {
    if (!selectedComp) return;
    setMsg(null);
    startTransition(async () => {
      const res = await moveGoldenTicketAction({
        competitionId: selectedComp.id,
        targetPosition: effectiveGoldenPos,
      });
      if (!res.ok) {
        setMsg(res.error ?? "Gagal memindahkan posisi Golden Ticket.");
      } else {
        const label =
          goldenSlotOptions.find((o) => o.position === effectiveGoldenPos)
            ?.label ?? `Posisi ${effectiveGoldenPos}`;
        setMsg(`Posisi Golden Ticket dipindahkan ke ${label}.`);
        router.refresh();
      }
    });
  }

  function handleShuffle(useAll15: boolean) {
    if (!selectedComp) return;
    const regLabels = registeredLabelsByComp?.[selectedId] ?? [];
    const pool = useAll15 ? TEAM_LABELS : regLabels;

    if (pool.length < 2) {
      setMsg(
        "Belum cukup tim yang mendaftar lewat form. Gunakan 'Acak 15 Tim (Semua Jurusan)' atau 'Buat Bagan Kosong'."
      );
      return;
    }

    if (
      matches.length > 0 &&
      !window.confirm(
        `Buat ulang bagan acak ${selectedComp.name} dengan ${pool.length} tim? Skor lama akan tereset.`
      )
    ) {
      return;
    }

    setMsg(null);
    startTransition(async () => {
      const res = await shuffleBracketAction({
        competitionId: selectedComp.id,
        teamLabels: pool,
        goldenTeams: goldenTeam ? [goldenTeam] : [],
        goldenPosition: effectiveGoldenPos,
      });
      if (!res.ok) {
        setMsg(res.error ?? "Gagal mengacak bagan.");
      } else {
        setMsg(
          `Bagan acak ${pool.length} tim berhasil dibuat${
            goldenTeam ? ` (Golden Ticket: ${goldenTeam})` : ""
          }.`
        );
        setShowSetup(false);
        setActiveRound(1);
        router.refresh();
      }
    });
  }

  if (competitions.length === 0) {
    return (
      <div className="rounded-2xl border border-border-warm bg-card p-6 text-sm text-ink-muted">
        Belum ada cabang lomba tim.
      </div>
    );
  }

  const currentRoundMatches = matches
    .filter((m) => !m.is_third_place && m.round === safeRound)
    .sort((a, b) => a.position - b.position);
  const thirdMatch = matches.find((m) => m.is_third_place) ?? null;

  return (
    <div className="space-y-5">
      {/* Pilih cabang lomba */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {competitions.map((comp) => (
          <button
            key={comp.id}
            type="button"
            onClick={() => {
              setSelectedId(comp.id);
              setGoldenPosSelection(null);
              setActiveRound(1);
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
          {/* Header cabang + tombol cepat */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border-warm bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase text-navy">
                {selectedComp.name}
              </h2>
              <p className="text-xs text-ink-muted sm:text-sm">
                {matches.length > 0
                  ? `${matches.length} partai aktif${
                      hasGolden ? ` | ${meta.goldenCount} Golden Ticket` : ""
                    }`
                  : "Bagan belum disimpan (publik melihat kerangka bagan kosong 15 tim)"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/bagan/${selectedComp.slug}`}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border-warm bg-surface px-3.5 text-xs font-bold text-navy hover:border-navy"
              >
                Lihat Publik
              </Link>
              <button
                type="button"
                onClick={() => setShowSetup((v) => !v)}
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy px-3.5 text-xs font-bold text-white hover:bg-navy-soft"
              >
                {showSetup || matches.length === 0
                  ? "Tutup Pengaturan Bagan"
                  : "Atur / Acak Ulang Bagan"}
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

          {/* Panel Setup Bagan & Golden Ticket */}
          {(showSetup || matches.length === 0) && (
            <div className="space-y-4 rounded-2xl border border-amber-300 bg-amber-50/40 p-5">
              <div>
                <h3 className="font-display text-xl font-extrabold uppercase text-navy">
                  Pengaturan Bagan 15 Tim &amp; Golden Ticket
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Setiap cabang lomba berisi <strong>15 tim</strong> (7 partai
                  Babak Pertama + <strong>1 Golden Ticket</strong> yang langsung
                  masuk Babak Kedua). Pilih tim Golden Ticket di bawah (opsional),
                  atau ubah manual kapan saja langsung di tab Babak Kedua.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="golden-ticket-team"
                    className="block text-xs font-bold uppercase tracking-wider text-navy"
                  >
                    Tim Penerima Golden Ticket (Opsional)
                  </label>
                  <select
                    id="golden-ticket-team"
                    value={goldenTeam}
                    onChange={(e) => setGoldenTeam(e.target.value)}
                    className="mt-1.5 block min-h-11 w-full rounded-lg border border-border-warm bg-card px-3 text-sm font-semibold text-navy"
                  >
                    <option value="">Acak otomatis</option>
                    {teamOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="golden-ticket-pos"
                    className="block text-xs font-bold uppercase tracking-wider text-navy"
                  >
                    Posisi Partai Golden Ticket
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <select
                      id="golden-ticket-pos"
                      value={effectiveGoldenPos}
                      onChange={(e) =>
                        setGoldenPosSelection(Number(e.target.value))
                      }
                      className="block min-h-11 min-w-0 flex-1 rounded-lg border border-border-warm bg-card px-3 text-sm font-semibold text-navy"
                    >
                      {goldenSlotOptions.map((opt) => (
                        <option key={opt.position} value={opt.position}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {matches.length > 0 && hasGolden && (
                      <button
                        type="button"
                        disabled={
                          pending || effectiveGoldenPos === currentGoldenPos
                        }
                        onClick={handleMoveGoldenPosition}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-navy px-3.5 text-xs font-bold text-white hover:bg-navy-soft disabled:opacity-50"
                      >
                        Pindahkan
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleShuffle(true)}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-bright disabled:opacity-60"
                >
                  {pending ? "Memproses..." : "Acak 15 Tim ke Bagan"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleInitEmpty}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border-2 border-navy bg-card px-4 text-sm font-bold text-navy hover:bg-navy hover:text-white disabled:opacity-60"
                >
                  Kosongkan Bagan (15 Tim)
                </button>
              </div>
            </div>
          )}

          {/* Editor Pertandingan per Babak */}
          {matches.length > 0 && (
            <div className="space-y-4">
              {/* Tab babak */}
              <div
                role="tablist"
                aria-label="Pilih babak untuk diedit"
                className="flex gap-2 overflow-x-auto pb-1"
              >
                {Array.from({ length: meta.rounds }, (_, i) => i + 1).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      role="tab"
                      aria-selected={safeRound === r}
                      onClick={() => setActiveRound(r)}
                      className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-bold transition-colors ${
                        safeRound === r
                          ? "bg-navy text-white"
                          : "border border-border-warm bg-card text-ink hover:border-navy"
                      }`}
                    >
                      {getRoundLabel(r, meta.rounds, hasGolden)}
                    </button>
                  )
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {currentRoundMatches.map((m, idx) => (
                  <MatchEditorCard
                    key={`${m.id}-${m.updated_at}`}
                    match={m}
                    title={
                      safeRound === meta.rounds
                        ? "Final"
                        : `Partai ${idx + 1}`
                    }
                    teamOptions={teamOptions}
                    onChanged={() => router.refresh()}
                  />
                ))}

                {safeRound === meta.rounds && thirdMatch && (
                  <MatchEditorCard
                    key={`${thirdMatch.id}-${thirdMatch.updated_at}`}
                    match={thirdMatch}
                    title="Penentuan Juara 3"
                    teamOptions={teamOptions}
                    onChanged={() => router.refresh()}
                  />
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
