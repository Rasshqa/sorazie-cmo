"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  FUNRUN_STATUS_LABEL,
  buildWaUrl,
  formatBibNumber,
  formatPhoneDisplay,
} from "@/lib/constants";
import type {
  Competition,
  FunrunParticipant,
  GlobalSettings,
  PaymentStatus,
  Team,
  TeamStatus,
} from "@/lib/supabase/types";
import {
  toggleCompetitionOpenAction,
  toggleFunrunOpenAction,
  updateFunrunPaymentAction,
  updateTeamStatusAction,
} from "@/app/admin/actions";

interface Props {
  settings: GlobalSettings;
  competitions: Competition[];
  funrun: FunrunParticipant[];
  teams: Team[];
}

export function AdminDashboard({
  settings,
  competitions,
  funrun,
  teams,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"funrun" | "teams" | "pengaturan">("funrun");
  const [search, setSearch] = useState("");
  const [medalFilter, setMedalFilter] = useState<string>("semua");
  const [compFilter, setCompFilter] = useState<string>("semua");
  const [pending, startTransition] = useTransition();

  const compMap = useMemo(() => {
    const map = new Map<number, Competition>();
    for (const c of competitions) map.set(c.id, c);
    return map;
  }, [competitions]);

  const stats = useMemo(() => {
    let freeMedals = 0;
    let paidMedals = 0;
    let paidDone = 0;
    for (const p of funrun) {
      if (p.medal === "gratis") freeMedals++;
      if (p.medal === "berbayar") {
        paidMedals++;
        if (p.payment_status === "lunas") paidDone++;
      }
    }
    return { freeMedals, paidMedals, paidDone };
  }, [funrun]);

  const filteredFunrun = useMemo(() => {
    const q = search.trim().toLowerCase();
    return funrun.filter((p) => {
      if (medalFilter === "gratis" && p.medal !== "gratis") return false;
      if (medalFilter === "berbayar" && p.medal !== "berbayar") return false;
      if (
        medalFilter === "menunggu" &&
        !(p.medal === "berbayar" && p.payment_status === "menunggu")
      ) {
        return false;
      }
      if (medalFilter === "tanpa" && p.medal !== "tanpa") return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        formatBibNumber(p.bib_number).includes(q) ||
        (p.class_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [funrun, search, medalFilter]);

  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      if (compFilter !== "semua" && String(t.competition_id) !== compFilter) {
        return false;
      }
      return true;
    });
  }, [teams, compFilter]);

  function handlePayment(id: string, next: PaymentStatus) {
    startTransition(async () => {
      await updateFunrunPaymentAction(id, next);
      router.refresh();
    });
  }

  function handleTeamStatus(id: string, next: TeamStatus) {
    startTransition(async () => {
      await updateTeamStatusAction(id, next);
      router.refresh();
    });
  }

  function handleToggleFunrun(next: boolean) {
    startTransition(async () => {
      await toggleFunrunOpenAction(next);
      router.refresh();
    });
  }

  function handleToggleComp(id: number, next: boolean) {
    startTransition(async () => {
      await toggleCompetitionOpenAction(id, next);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Ringkasan angka real dari database */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">Fun Run</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {funrun.length}
            <span className="text-base font-semibold text-ink-muted">
              /{settings.funrun_quota}
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">Medali Gratis</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {stats.freeMedals}
          </p>
        </div>
        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">
            Medali Rp13.000
          </p>
          <p className="font-display mt-1 text-3xl font-extrabold text-brand">
            {stats.paidDone}/{stats.paidMedals}
            <span className="ml-1 text-xs font-semibold text-ink-muted">
              lunas
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">Tim Lomba</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {teams.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-warm pb-3">
        <div role="tablist" className="flex gap-2">
          {(
            [
              { id: "funrun", label: `Fun Run (${funrun.length})` },
              { id: "teams", label: `Tim Lomba (${teams.length})` },
              { id: "pengaturan", label: "Buka/Tutup" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-11 rounded-lg px-4 text-sm font-bold transition-colors ${
                tab === t.id
                  ? "bg-navy text-white"
                  : "border border-border-warm bg-card text-ink hover:border-navy"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/export/funrun"
            className="inline-flex min-h-10 items-center rounded-lg border border-navy px-3.5 text-xs font-bold text-navy hover:bg-navy hover:text-white"
          >
            Export CSV Fun Run
          </a>
          <a
            href="/api/export/teams"
            className="inline-flex min-h-10 items-center rounded-lg border border-navy px-3.5 text-xs font-bold text-navy hover:bg-navy hover:text-white"
          >
            Export CSV Tim
          </a>
        </div>
      </div>

      {/* TAB FUN RUN */}
      {tab === "funrun" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, nomor dada, kelas, atau kode..."
              className="min-h-11 flex-1 rounded-xl border border-border-warm bg-card px-4 text-sm text-navy"
            />
            <select
              aria-label="Filter medali"
              value={medalFilter}
              onChange={(e) => setMedalFilter(e.target.value)}
              className="min-h-11 rounded-xl border border-border-warm bg-card px-3.5 text-sm text-navy"
            >
              <option value="semua">Semua Medali</option>
              <option value="menunggu">Berbayar: Menunggu</option>
              <option value="berbayar">Semua Berbayar (Rp13.000)</option>
              <option value="gratis">Medali Gratis (Kuota Kelas)</option>
              <option value="tanpa">Tanpa Medali</option>
            </select>
          </div>

          {filteredFunrun.length === 0 ? (
            <div className="rounded-xl border border-border-warm bg-card p-6 text-center text-sm text-ink-muted">
              Belum ada data peserta Fun Run yang cocok.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border-warm bg-card">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-border-warm bg-surface text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">No Dada</th>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">Status / Kelas</th>
                    <th className="px-4 py-3">Medali</th>
                    <th className="px-4 py-3">Aksi Bayar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm">
                  {filteredFunrun.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-display text-xl font-extrabold text-navy">
                        {formatBibNumber(p.bib_number)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-navy">{p.full_name}</p>
                        <p className="font-mono text-xs text-ink-muted">
                          {p.code}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">
                          {FUNRUN_STATUS_LABEL[p.status]}
                        </p>
                        {p.class_name && (
                          <p className="text-xs font-semibold text-ink-muted">
                            {p.class_name}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {p.medal === "gratis" ? (
                          <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-900">
                            Gratis
                          </span>
                        ) : p.medal === "tanpa" ? (
                          <span className="rounded bg-surface-alt px-2 py-0.5 text-xs font-semibold text-ink-muted">
                            Tanpa Medali
                          </span>
                        ) : (
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-bold ${
                              p.payment_status === "lunas"
                                ? "bg-green-100 text-green-900"
                                : "bg-amber-100 text-amber-950"
                            }`}
                          >
                            Rp13.000 ({p.payment_status})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {p.medal === "berbayar" ? (
                          p.payment_status === "lunas" ? (
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => handlePayment(p.id, "menunggu")}
                              className="min-h-9 rounded-lg border border-border-warm px-3 text-xs font-semibold text-ink-muted hover:border-navy hover:text-navy"
                            >
                              Batal Lunas
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => handlePayment(p.id, "lunas")}
                              className="min-h-9 rounded-lg bg-navy px-3 text-xs font-bold text-white hover:bg-navy-soft"
                            >
                              Tandai Lunas
                            </button>
                          )
                        ) : (
                          <span className="text-xs text-ink-muted">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB TIM LOMBA */}
      {tab === "teams" && (
        <div className="space-y-4">
          <select
            aria-label="Filter cabang lomba"
            value={compFilter}
            onChange={(e) => setCompFilter(e.target.value)}
            className="min-h-11 rounded-xl border border-border-warm bg-card px-4 text-sm text-navy"
          >
            <option value="semua">Semua Cabang Lomba Tim</option>
            {competitions
              .filter((c) => c.kind === "team")
              .map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
          </select>

          {filteredTeams.length === 0 ? (
            <div className="rounded-xl border border-border-warm bg-card p-6 text-center text-sm text-ink-muted">
              Belum ada tim terdaftar.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTeams.map((t) => {
                const comp = compMap.get(t.competition_id);
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-border-warm bg-card p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-brand">
                          {comp?.name ?? "Lomba"} | Kode:{" "}
                          <span className="font-mono">{t.code}</span>
                        </p>
                        <h3 className="font-display mt-0.5 text-2xl font-extrabold text-navy">
                          {t.grade} {t.jurusan}
                        </h3>
                        <p className="mt-1 text-sm text-ink-muted">
                          Perwakilan: <strong>{t.rep_name}</strong> (
                          <a
                            href={buildWaUrl(t.rep_phone)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-brand underline"
                          >
                            {formatPhoneDisplay(t.rep_phone)}
                          </a>
                          )
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(
                          ["terdaftar", "diverifikasi", "ditolak"] as TeamStatus[]
                        ).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={pending || t.status === st}
                            onClick={() => handleTeamStatus(t.id, st)}
                            className={`min-h-9 rounded-lg px-3 text-xs font-bold uppercase ${
                              t.status === st
                                ? "bg-navy text-white"
                                : "border border-border-warm bg-surface text-ink-muted hover:border-navy hover:text-navy"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 border-t border-border-warm pt-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                        Anggota ({t.members.length})
                      </p>
                      <ul className="mt-1.5 grid gap-1 text-sm sm:grid-cols-2">
                        {t.members.map((m, idx) => (
                          <li key={idx} className="text-ink">
                            {idx + 1}. {m.name}{" "}
                            <span className="text-xs text-ink-muted">
                              ({m.class}, {m.gender === "P" ? "Putri" : "Putra"})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB PENGATURAN BUKA/TUTUP */}
      {tab === "pengaturan" && (
        <div className="divide-y divide-border-warm rounded-2xl border border-border-warm bg-card">
          <div className="flex items-center justify-between gap-4 p-5">
            <div>
              <p className="font-bold text-navy">Pendaftaran Fun Run</p>
              <p className="text-xs text-ink-muted">
                Kuota maksimal {settings.funrun_quota} peserta.
              </p>
            </div>
            <button
              type="button"
              disabled={pending}
              onClick={() => handleToggleFunrun(!settings.funrun_open)}
              className={`min-h-10 rounded-lg px-4 text-sm font-bold text-white ${
                settings.funrun_open
                  ? "bg-green-700 hover:bg-green-800"
                  : "bg-red-700 hover:bg-red-800"
              }`}
            >
              {settings.funrun_open ? "Dibuka" : "Ditutup"}
            </button>
          </div>

          {competitions
            .filter((c) => c.kind === "team")
            .map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 p-5"
              >
                <div>
                  <p className="font-bold text-navy">{c.name}</p>
                  <p className="text-xs text-ink-muted">
                    {c.format_label ?? "Ketentuan menyusul"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleToggleComp(c.id, !c.is_open)}
                  className={`min-h-10 rounded-lg px-4 text-sm font-bold text-white ${
                    c.is_open
                      ? "bg-green-700 hover:bg-green-800"
                      : "bg-red-700 hover:bg-red-800"
                  }`}
                >
                  {c.is_open ? "Dibuka" : "Ditutup"}
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
