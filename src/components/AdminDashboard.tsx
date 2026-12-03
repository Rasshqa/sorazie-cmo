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
  ClassItem,
  Competition,
  FunrunParticipant,
  GlobalSettings,
  MatchRow,
  PaymentStatus,
  Team,
  TeamPublic,
  TeamStatus,
} from "@/lib/supabase/types";
import {
  deleteFunrunParticipantAction,
  deleteTeamAction,
  toggleCompetitionOpenAction,
  toggleFunrunOpenAction,
  updateFunrunPaymentAction,
  updateFunrunSettingsAction,
  updateTeamStatusAction,
} from "@/app/ziebazoka/actions";
import { PanitiaDashboard } from "@/components/PanitiaDashboard";

interface Props {
  settings: GlobalSettings;
  classes: ClassItem[];
  competitions: Competition[];
  funrun: FunrunParticipant[];
  teams: Team[];
  matchesByComp: Record<number, MatchRow[]>;
  teamsPublicByComp: Record<number, TeamPublic[]>;
}

type AdminTab = "funrun" | "rekap-kelas" | "teams" | "bagan" | "pengaturan";

export function AdminDashboard({
  settings,
  classes,
  competitions,
  funrun,
  teams,
  matchesByComp,
  teamsPublicByComp,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("funrun");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState<string>("semua");
  const [medalFilter, setMedalFilter] = useState<string>("semua");
  const [onlyIncompleteClass, setOnlyIncompleteClass] = useState(false);
  const [compFilter, setCompFilter] = useState<string>("semua");

  // Pengaturan kuota
  const initialOpenQuota =
    settings.open_quota ?? Math.max(0, settings.funrun_quota - 200);
  const [openQuotaInput, setOpenQuotaInput] = useState(
    String(initialOpenQuota)
  );
  const [medalStockInput, setMedalStockInput] = useState(
    String(settings.medal_stock)
  );
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  const [pending, startTransition] = useTransition();

  const teamCompetitions = useMemo(
    () => competitions.filter((c) => c.kind === "team"),
    [competitions]
  );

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
      if (classFilter === "non-kelas" && p.class_id !== null) return false;
      if (
        classFilter !== "semua" &&
        classFilter !== "non-kelas" &&
        String(p.class_id) !== classFilter
      ) {
        return false;
      }
      if (medalFilter === "gratis" && p.medal !== "gratis") return false;
      if (medalFilter === "berbayar" && p.medal !== "berbayar") return false;
      if (
        medalFilter === "menunggu" &&
        !(p.medal === "berbayar" && p.payment_status === "menunggu")
      ) {
        return false;
      }
      if (
        medalFilter === "lunas" &&
        !(p.medal === "berbayar" && p.payment_status === "lunas")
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
  }, [funrun, search, classFilter, medalFilter]);

  const classRecap = useMemo(() => {
    const byClass = new Map<
      number,
      {
        total: number;
        hasWali: boolean;
        hasKm: boolean;
        hasSekre: boolean;
        hasBendahara: boolean;
        freeMedals: number;
        paidMedals: number;
      }
    >();

    for (const p of funrun) {
      if (p.class_id === null) continue;
      const entry = byClass.get(p.class_id) ?? {
        total: 0,
        hasWali: false,
        hasKm: false,
        hasSekre: false,
        hasBendahara: false,
        freeMedals: 0,
        paidMedals: 0,
      };
      entry.total++;
      if (p.status === "wali_kelas") entry.hasWali = true;
      if (p.status === "ketua_kelas") entry.hasKm = true;
      if (p.status === "sekretaris") entry.hasSekre = true;
      if (p.status === "bendahara") entry.hasBendahara = true;
      if (p.medal === "gratis") entry.freeMedals++;
      if (p.medal === "berbayar") entry.paidMedals++;
      byClass.set(p.class_id, entry);
    }

    return classes
      .map((cls) => {
        const d = byClass.get(cls.id) ?? {
          total: 0,
          hasWali: false,
          hasKm: false,
          hasSekre: false,
          hasBendahara: false,
          freeMedals: 0,
          paidMedals: 0,
        };
        const coreCount =
          Number(d.hasWali) +
          Number(d.hasKm) +
          Number(d.hasSekre) +
          Number(d.hasBendahara);
        return { ...cls, ...d, coreCount };
      })
      .filter((row) => (!onlyIncompleteClass ? true : row.coreCount < 4));
  }, [classes, funrun, onlyIncompleteClass]);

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

  function handleDeleteFunrun(p: FunrunParticipant) {
    if (
      !window.confirm(
        `Hapus peserta Fun Run "${p.full_name}" (No Dada ${formatBibNumber(
          p.bib_number
        )})? Nomor dada ini akan kembali tersedia.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      await deleteFunrunParticipantAction(p.id);
      router.refresh();
    });
  }

  function handleTeamStatus(id: string, next: TeamStatus) {
    startTransition(async () => {
      await updateTeamStatusAction(id, next);
      router.refresh();
    });
  }

  function handleDeleteTeam(t: Team) {
    if (
      !window.confirm(
        `Hapus tim ${t.grade} ${t.jurusan} (${t.code}) secara permanen?`
      )
    ) {
      return;
    }
    startTransition(async () => {
      await deleteTeamAction(t.id);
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

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsMsg(null);
    startTransition(async () => {
      const res = await updateFunrunSettingsAction({
        openQuota: Number(openQuotaInput),
        medalStock: Number(medalStockInput),
      });
      if (!res.ok) {
        setSettingsMsg(res.error ?? "Gagal menyimpan.");
      } else {
        setSettingsMsg("Kuota terbuka dan stok medali berhasil disimpan.");
        router.refresh();
      }
    });
  }

  const totalMedalsNeeded = stats.freeMedals + stats.paidMedals;

  return (
    <div className="space-y-6">
      {/* Ringkasan angka real dari database */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">Fun Run</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {funrun.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Tanpa batas kuota
          </p>
        </div>

        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">Total Medali</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {totalMedalsNeeded}
            <span className="text-base font-semibold text-ink-muted">
              /{settings.medal_stock}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {stats.freeMedals} gratis, {stats.paidMedals} pesan
          </p>
        </div>

        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">
            Bayar Medali Rp13rb
          </p>
          <p className="font-display mt-1 text-3xl font-extrabold text-brand">
            {stats.paidDone}/{stats.paidMedals}
            <span className="ml-1 text-xs font-semibold text-ink-muted">
              lunas
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Menunggu: {stats.paidMedals - stats.paidDone}
          </p>
        </div>

        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">Tim Lomba</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {teams.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {teams.filter((t) => t.status === "diverifikasi").length}{" "}
            terverifikasi
          </p>
        </div>
      </div>

      {/* Tabs + Export CSV */}
      <div className="flex flex-col gap-3 border-b border-border-warm pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: "funrun", label: `Fun Run (${funrun.length})` },
              { id: "rekap-kelas", label: "Rekap Kelas" },
              { id: "teams", label: `Tim (${teams.length})` },
              { id: "bagan", label: "Bagan Realtime" },
              { id: "pengaturan", label: "Kuota & Buka/Tutup" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-bold transition-colors ${
                tab === t.id
                  ? "bg-navy text-white"
                  : "border border-border-warm bg-card text-ink hover:border-navy"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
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

      {/* TAB 1: FUN RUN */}
      {tab === "funrun" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, nomor dada, kelas, atau kode..."
              className="min-h-11 rounded-xl border border-border-warm bg-card px-4 text-sm text-navy sm:col-span-5"
            />
            <select
              aria-label="Filter kelas"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="min-h-11 rounded-xl border border-border-warm bg-card px-3 text-sm text-navy sm:col-span-4"
            >
              <option value="semua">Semua Kelas &amp; Guru/TU</option>
              <option value="non-kelas">Guru Mapel &amp; TU</option>
              {classes.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter medali"
              value={medalFilter}
              onChange={(e) => setMedalFilter(e.target.value)}
              className="min-h-11 rounded-xl border border-border-warm bg-card px-3 text-sm text-navy sm:col-span-3"
            >
              <option value="semua">Semua Medali</option>
              <option value="menunggu">Berbayar: Menunggu</option>
              <option value="lunas">Berbayar: Lunas</option>
              <option value="berbayar">Semua Berbayar</option>
              <option value="gratis">Medali Gratis</option>
              <option value="tanpa">Tanpa Medali</option>
            </select>
          </div>

          <p className="text-xs text-ink-muted">
            Menampilkan <strong>{filteredFunrun.length}</strong> dari{" "}
            {funrun.length} peserta.
          </p>

          {filteredFunrun.length === 0 ? (
            <div className="rounded-xl border border-border-warm bg-card p-6 text-center text-sm text-ink-muted">
              Belum ada data peserta Fun Run yang cocok.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border-warm bg-card">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-b border-border-warm bg-surface text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">No Dada</th>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">Status / Kelas</th>
                    <th className="px-4 py-3">Medali</th>
                    <th className="px-4 py-3">Syarat 5 km &amp; Kesehatan</th>
                    <th className="px-4 py-3">Aksi</th>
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
                        <div className="flex flex-col items-start gap-1">
                          {p.terms_confirmed_at ? (
                            <span className="rounded bg-green-100 px-2 py-0.5 text-[11px] font-bold text-green-900">
                              Siap 5 km
                            </span>
                          ) : (
                            <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                              Belum konfirmasi
                            </span>
                          )}
                          {p.has_medical_history ? (
                            <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-900">
                              Riwayat: {p.medical_history_note || "Ada"}
                            </span>
                          ) : p.terms_confirmed_at ? (
                            <span className="text-[11px] text-ink-muted">
                              Tidak ada riwayat
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {p.medal === "berbayar" &&
                            (p.payment_status === "lunas" ? (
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
                            ))}
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => handleDeleteFunrun(p)}
                            className="min-h-9 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REKAP PER KELAS */}
      {tab === "rekap-kelas" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              Pantau kelengkapan 4 orang wajib per kelas (Wali Kelas, KM,
              Sekretaris, Bendahara).
            </p>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border-warm bg-card px-3.5 text-xs font-bold text-navy">
              <input
                type="checkbox"
                checked={onlyIncompleteClass}
                onChange={(e) => setOnlyIncompleteClass(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
              Hanya tampilkan yang belum lengkap (4 wajib)
            </label>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border-warm bg-card">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border-warm bg-surface text-xs uppercase text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Wajib (4)</th>
                  <th className="px-4 py-3">Wali</th>
                  <th className="px-4 py-3">KM</th>
                  <th className="px-4 py-3">Sekre</th>
                  <th className="px-4 py-3">Bendahara</th>
                  <th className="px-4 py-3">Total Daftar</th>
                  <th className="px-4 py-3">Medali Rp13rb</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {classRecap.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2.5 font-bold text-navy">
                      {row.name}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-bold ${
                          row.coreCount === 4
                            ? "bg-green-100 text-green-900"
                            : "bg-amber-100 text-amber-950"
                        }`}
                      >
                        {row.coreCount}/4
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {row.hasWali ? "Ada" : "-"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {row.hasKm ? "Ada" : "-"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {row.hasSekre ? "Ada" : "-"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {row.hasBendahara ? "Ada" : "-"}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-navy">
                      {row.total}
                    </td>
                    <td className="px-4 py-2.5 text-ink-muted">
                      {row.paidMedals}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TIM LOMBA */}
      {tab === "teams" && (
        <div className="space-y-4">
          <select
            aria-label="Filter cabang lomba"
            value={compFilter}
            onChange={(e) => setCompFilter(e.target.value)}
            className="min-h-11 rounded-xl border border-border-warm bg-card px-4 text-sm text-navy"
          >
            <option value="semua">Semua Cabang Lomba Tim</option>
            {teamCompetitions.map((c) => (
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
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleDeleteTeam(t)}
                          className="min-h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Hapus
                        </button>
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

      {/* TAB 4: BAGAN REALTIME */}
      {tab === "bagan" && (
        <PanitiaDashboard
          competitions={teamCompetitions}
          matchesByComp={matchesByComp}
          registeredLabelsByComp={Object.fromEntries(
            Object.entries(teamsPublicByComp).map(([k, list]) => [
              Number(k),
              list.map((t) => t.label),
            ])
          )}
        />
      )}

      {/* TAB 5: PENGATURAN KUOTA & BUKA/TUTUP */}
      {tab === "pengaturan" && (
        <div className="space-y-6">
          {/* Atur Kuota Fun Run & Stok Medali */}
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl border border-border-warm bg-card p-5 sm:p-6"
          >
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy">
              Pengaturan Kuota Fun Run
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              200 slot otomatis dikunci khusus untuk 4 perwakilan per kelas
              (medali gratis). Atur kuota terbuka untuk warga SMKN 1 Cianjur di
              bawah ini (total nomor dada = 200 + kuota terbuka).
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="open-quota"
                  className="block text-sm font-bold text-navy"
                >
                  Kuota Terbuka Warga SMKN 1 Cianjur
                </label>
                <input
                  id="open-quota"
                  type="number"
                  min={0}
                  max={799}
                  required
                  value={openQuotaInput}
                  onChange={(e) => setOpenQuotaInput(e.target.value)}
                  className="mt-1.5 block min-h-11 w-full rounded-xl border border-border-warm bg-surface px-4 text-base font-bold text-navy"
                />
                <p className="mt-1 text-xs text-ink-muted">
                  Total kuota keseluruhan:{" "}
                  <strong>{200 + (Number(openQuotaInput) || 0)}</strong> peserta
                </p>
              </div>

              <div>
                <label
                  htmlFor="medal-stock"
                  className="block text-sm font-bold text-navy"
                >
                  Stok Medali Tersedia
                </label>
                <input
                  id="medal-stock"
                  type="number"
                  min={0}
                  max={5000}
                  required
                  value={medalStockInput}
                  onChange={(e) => setMedalStockInput(e.target.value)}
                  className="mt-1.5 block min-h-11 w-full rounded-xl border border-border-warm bg-surface px-4 text-base font-bold text-navy"
                />
              </div>
            </div>

            {settingsMsg && (
              <p className="mt-3 text-sm font-semibold text-brand">
                {settingsMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-navy px-5 text-sm font-bold text-white hover:bg-navy-soft disabled:opacity-60"
            >
              {pending ? "Menyimpan..." : "Simpan Kuota & Stok"}
            </button>
          </form>

          {/* Toggle Buka / Tutup Lomba */}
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

            {teamCompetitions.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 p-5"
              >
                <div>
                  <p className="font-bold text-navy">{c.name}</p>
                  <p className="text-xs text-ink-muted">
                    {c.format_label ?? "Lomba Tim"}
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
        </div>
      )}
    </div>
  );
}
