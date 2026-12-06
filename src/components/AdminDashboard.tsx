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

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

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
  const [onlyActiveClass, setOnlyActiveClass] = useState(false);
  const [compFilter, setCompFilter] = useState<string>("semua");
  const [visibleCount, setVisibleCount] = useState(50);
  const [copiedRecap, setCopiedRecap] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<PendingConfirm | null>(
    null
  );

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
    let tanpaMedals = 0;
    let paidMedals = 0;
    let paidDone = 0;
    let confirmedCount = 0;
    let medicalCount = 0;
    for (const p of funrun) {
      if (p.medal === "gratis") freeMedals++;
      if (p.medal === "tanpa") tanpaMedals++;
      if (p.medal === "berbayar") {
        paidMedals++;
        if (p.payment_status === "lunas") paidDone++;
      }
      if (p.terms_confirmed_at) confirmedCount++;
      if (p.has_medical_history) medicalCount++;
    }
    return {
      freeMedals,
      tanpaMedals,
      paidMedals,
      paidDone,
      confirmedCount,
      medicalCount,
    };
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
      if (medalFilter === "riwayat" && !p.has_medical_history) return false;
      if (medalFilter === "belum-konfirmasi" && Boolean(p.terms_confirmed_at)) {
        return false;
      }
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
        paidMedals: number;
        paidDone: number;
        tanpaMedals: number;
        confirmed: number;
        medicalCount: number;
      }
    >();

    for (const p of funrun) {
      if (p.class_id === null) continue;
      const entry = byClass.get(p.class_id) ?? {
        total: 0,
        paidMedals: 0,
        paidDone: 0,
        tanpaMedals: 0,
        confirmed: 0,
        medicalCount: 0,
      };
      entry.total++;
      if (p.medal === "berbayar") {
        entry.paidMedals++;
        if (p.payment_status === "lunas") entry.paidDone++;
      } else if (p.medal === "tanpa") {
        entry.tanpaMedals++;
      }
      if (p.terms_confirmed_at) entry.confirmed++;
      if (p.has_medical_history) entry.medicalCount++;
      byClass.set(p.class_id, entry);
    }

    return classes
      .map((cls) => {
        const d = byClass.get(cls.id) ?? {
          total: 0,
          paidMedals: 0,
          paidDone: 0,
          tanpaMedals: 0,
          confirmed: 0,
          medicalCount: 0,
        };
        return { ...cls, ...d };
      })
      .filter((row) => (!onlyActiveClass ? true : row.total > 0));
  }, [classes, funrun, onlyActiveClass]);

  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      if (compFilter !== "semua" && String(t.competition_id) !== compFilter) {
        return false;
      }
      return true;
    });
  }, [teams, compFilter]);

  function runConfirmedAction() {
    if (!confirmDialog) return;
    const action = confirmDialog.onConfirm;
    setConfirmDialog(null);
    startTransition(async () => {
      await action();
      router.refresh();
    });
  }

  function requestPayment(p: FunrunParticipant, next: PaymentStatus) {
    const isLunas = next === "lunas";
    setConfirmDialog({
      title: isLunas ? "Tandai Pembayaran Lunas?" : "Batalkan Status Lunas?",
      description: isLunas
        ? `Pastikan ${p.full_name} (No. Dada ${formatBibNumber(
            p.bib_number
          )}) benar-benar sudah membayar medali Rp13.000.`
        : `Status pembayaran medali ${p.full_name} (No. Dada ${formatBibNumber(
            p.bib_number
          )}) akan dikembalikan menjadi Menunggu.`,
      confirmLabel: isLunas ? "Ya, Tandai Lunas" : "Ya, Batalkan Lunas",
      danger: !isLunas,
      onConfirm: async () => {
        await updateFunrunPaymentAction(p.id, next);
      },
    });
  }

  function requestDeleteFunrun(p: FunrunParticipant) {
    setConfirmDialog({
      title: "Hapus Peserta Fun Run?",
      description: `Data "${p.full_name}" (No. Dada ${formatBibNumber(
        p.bib_number
      )}, Kode ${p.code}) akan dihapus permanen dan tidak bisa dikembalikan.`,
      confirmLabel: "Ya, Hapus Permanen",
      danger: true,
      onConfirm: async () => {
        await deleteFunrunParticipantAction(p.id);
      },
    });
  }

  function requestTeamStatus(t: Team, next: TeamStatus) {
    const compName = compMap.get(t.competition_id)?.name ?? "Lomba Tim";
    setConfirmDialog({
      title: `Ubah Status Tim ke "${next.toUpperCase()}"?`,
      description: `Tim ${t.grade} ${t.jurusan} pada cabang ${compName} (Kode ${t.code}) akan diubah statusnya menjadi ${next}.`,
      confirmLabel: `Ya, Ubah ke ${next}`,
      danger: next === "ditolak",
      onConfirm: async () => {
        await updateTeamStatusAction(t.id, next);
      },
    });
  }

  function requestDeleteTeam(t: Team) {
    const compName = compMap.get(t.competition_id)?.name ?? "Lomba Tim";
    setConfirmDialog({
      title: "Hapus Tim Lomba?",
      description: `Tim ${t.grade} ${t.jurusan} pada cabang ${compName} (Kode ${t.code}) akan dihapus permanen dari database.`,
      confirmLabel: "Ya, Hapus Permanen",
      danger: true,
      onConfirm: async () => {
        await deleteTeamAction(t.id);
      },
    });
  }

  function requestToggleFunrun(next: boolean) {
    setConfirmDialog({
      title: next ? "Buka Pendaftaran Fun Run?" : "Tutup Pendaftaran Fun Run?",
      description: next
        ? "Peserta akan dapat kembali mengisi formulir pendaftaran Fun Run di website."
        : "Formulir pendaftaran Fun Run akan ditutup sehingga tidak ada peserta baru yang bisa mendaftar.",
      confirmLabel: next ? "Ya, Buka Pendaftaran" : "Ya, Tutup Pendaftaran",
      danger: !next,
      onConfirm: async () => {
        await toggleFunrunOpenAction(next);
      },
    });
  }

  function requestToggleComp(c: Competition, next: boolean) {
    setConfirmDialog({
      title: next ? `Buka ${c.name}?` : `Tutup ${c.name}?`,
      description: next
        ? `Pendaftaran tim untuk cabang ${c.name} akan dibuka kembali.`
        : `Pendaftaran tim untuk cabang ${c.name} akan ditutup sementara.`,
      confirmLabel: next ? "Ya, Buka" : "Ya, Tutup",
      danger: !next,
      onConfirm: async () => {
        await toggleCompetitionOpenAction(c.id, next);
      },
    });
  }

  async function handleCopyRecap() {
    const teamCounts = teamCompetitions
      .map((c) => {
        const list = teams.filter((t) => t.competition_id === c.id);
        const verif = list.filter((t) => t.status === "diverifikasi").length;
        return `- ${c.name}: ${list.length} tim (${verif} diverifikasi)`;
      })
      .join("\n");

    const medicalList = funrun
      .filter((p) => p.has_medical_history)
      .map(
        (p) =>
          `- No.${formatBibNumber(p.bib_number)} ${p.full_name} (${
            p.class_name ?? FUNRUN_STATUS_LABEL[p.status]
          }): ${p.medical_history_note || "Ada"}`
      )
      .join("\n");

    const text = [
      "REKAP PENDAFTARAN SORAZIE SMKN 1 CIANJUR",
      "",
      "1. FUN RUN",
      `- Total pendaftar: ${funrun.length} orang`,
      `- Beli medali Rp13.000: ${stats.paidMedals} orang (Lunas: ${stats.paidDone}, Belum lunas: ${stats.paidMedals - stats.paidDone})`,
      `- Tanpa medali: ${stats.tanpaMedals} orang`,
      `- Data lama (via Wali Kelas): ${stats.freeMedals} orang`,
      `- Sudah konfirmasi syarat 5 km: ${stats.confirmedCount} / ${funrun.length} orang`,
      `- Memiliki riwayat penyakit: ${stats.medicalCount} orang`,
      medicalList ? `\nDaftar Riwayat Penyakit:\n${medicalList}` : "",
      "",
      "2. LOMBA TIM",
      teamCounts,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopiedRecap(true);
      setTimeout(() => setCopiedRecap(false), 2500);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  }

  const verifiedTeamsCount = teams.filter(
    (t) => t.status === "diverifikasi"
  ).length;

  return (
    <div className="space-y-6">
      {/* Ringkasan angka real dari database (tanpa tampilan kuota Fun Run) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">
            Total Peserta Fun Run
          </p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {funrun.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {stats.confirmedCount} sudah konfirmasi 5 km
          </p>
        </div>

        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">
            Beli Medali (Rp13.000)
          </p>
          <p className="font-display mt-1 text-3xl font-extrabold text-brand">
            {stats.paidDone}/{stats.paidMedals}
            <span className="ml-1 text-xs font-semibold text-ink-muted">
              lunas
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Belum bayar: {stats.paidMedals - stats.paidDone} orang
          </p>
        </div>

        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">
            Catatan Kesehatan
          </p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {stats.medicalCount}
            <span className="ml-1 text-xs font-semibold text-red-700">
              riwayat
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {stats.tanpaMedals} tanpa medali, {stats.freeMedals} data lama
          </p>
        </div>

        <div className="rounded-xl border border-border-warm bg-card p-4">
          <p className="text-xs font-semibold text-ink-muted">Tim Lomba</p>
          <p className="font-display mt-1 text-3xl font-extrabold text-navy">
            {teams.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {verifiedTeamsCount} sudah diverifikasi
          </p>
        </div>
      </div>

      {/* Pusat Rekap Cepat untuk Panitia */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border-warm bg-surface-alt p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-navy">Rekap &amp; Unduh Data</p>
          <p className="text-xs text-ink-muted">
            Salin ringkasan untuk dibagikan ke grup panitia, atau unduh tabel
            lengkap dalam format Excel/CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyRecap}
            className="inline-flex min-h-10 items-center rounded-lg bg-brand px-3.5 text-xs font-bold text-white transition-colors hover:bg-brand-bright"
          >
            {copiedRecap
              ? "Ringkasan Tersalin ke Clipboard"
              : "Salin Rekap ke WhatsApp"}
          </button>
          <a
            href="/api/export/funrun"
            className="inline-flex min-h-10 items-center rounded-lg border border-navy bg-card px-3.5 text-xs font-bold text-navy hover:bg-navy hover:text-white"
          >
            Unduh Excel / CSV Fun Run
          </a>
          <a
            href="/api/export/teams"
            className="inline-flex min-h-10 items-center rounded-lg border border-navy bg-card px-3.5 text-xs font-bold text-navy hover:bg-navy hover:text-white"
          >
            Unduh Excel / CSV Tim
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        className="flex gap-2 overflow-x-auto border-b border-border-warm pb-3"
      >
        {(
          [
            { id: "funrun", label: `Peserta Fun Run (${funrun.length})` },
            { id: "rekap-kelas", label: "Rekap per Kelas" },
            { id: "teams", label: `Tim Lomba (${teams.length})` },
            { id: "bagan", label: "Atur Bagan & Skor" },
            { id: "pengaturan", label: "Buka / Tutup Lomba" },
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

      {/* TAB 1: FUN RUN */}
      {tab === "funrun" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border-warm bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <strong className="text-navy">Panduan singkat:</strong> Gunakan
            kotak cari untuk menemukan peserta berdasarkan nama, kelas, atau
            nomor dada. Klik <strong>Tandai Lunas</strong> jika peserta sudah
            membayar medali Rp13.000. Setiap tombol aksi akan meminta konfirmasi
            ulang agar tidak salah klik.
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(50);
              }}
              placeholder="Cari nama, nomor dada, kelas, atau kode..."
              className="min-h-11 rounded-xl border border-border-warm bg-card px-4 text-sm text-navy sm:col-span-5"
            />
            <select
              aria-label="Filter kelas"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setVisibleCount(50);
              }}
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
              aria-label="Filter medali dan status"
              value={medalFilter}
              onChange={(e) => {
                setMedalFilter(e.target.value);
                setVisibleCount(50);
              }}
              className="min-h-11 rounded-xl border border-border-warm bg-card px-3 text-sm text-navy sm:col-span-3"
            >
              <option value="semua">Semua Medali &amp; Status</option>
              <option value="menunggu">Beli Medali: Belum Bayar</option>
              <option value="lunas">Beli Medali: Lunas</option>
              <option value="berbayar">Semua Beli Medali</option>
              <option value="tanpa">Tanpa Medali</option>
              <option value="gratis">Data Lama (via Wali Kelas)</option>
              <option value="riwayat">Ada Riwayat Penyakit</option>
              <option value="belum-konfirmasi">Belum Konfirmasi 5 km</option>
            </select>
          </div>

          <p className="text-xs text-ink-muted">
            Menampilkan{" "}
            <strong>
              {Math.min(visibleCount, filteredFunrun.length)}
            </strong>{" "}
            dari <strong>{filteredFunrun.length}</strong> hasil (total{" "}
            {funrun.length} peserta).
          </p>

          {filteredFunrun.length === 0 ? (
            <div className="rounded-xl border border-border-warm bg-card p-6 text-center text-sm text-ink-muted">
              Belum ada data peserta Fun Run yang cocok dengan filter ini.
            </div>
          ) : (
            <>
              {/* Tampilan Kartu Khusus Mobile (mudah dibaca & diklik di HP tanpa scroll menyamping) */}
              <div className="space-y-3 md:hidden">
                {filteredFunrun.slice(0, visibleCount).map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-border-warm bg-card p-4 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-navy text-white">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-orange-300">
                            No
                          </span>
                          <span className="font-display text-xl font-extrabold leading-none">
                            {formatBibNumber(p.bib_number)}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold leading-snug text-navy">
                            {p.full_name}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {FUNRUN_STATUS_LABEL[p.status]}
                            {p.class_name ? ` • ${p.class_name}` : ""}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            Kode: {p.code}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Badge Medali & Kesehatan */}
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border-warm pt-3">
                      {p.medal === "gratis" ? (
                        <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-900">
                          Data Lama (Wali Kelas)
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
                          Rp13.000 (
                          {p.payment_status === "lunas"
                            ? "Lunas"
                            : "Belum bayar"}
                          )
                        </span>
                      )}

                      {p.terms_confirmed_at ? (
                        <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-900">
                          Siap 5 km
                        </span>
                      ) : (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-950">
                          Belum konfirmasi 5 km
                        </span>
                      )}

                      {p.has_medical_history && (
                        <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-900">
                          Riwayat: {p.medical_history_note || "Ada"}
                        </span>
                      )}
                    </div>

                    {/* Tombol Aksi Ramah Jempol */}
                    <div className="mt-3 flex gap-2">
                      {p.medal === "berbayar" &&
                        (p.payment_status === "lunas" ? (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => requestPayment(p, "menunggu")}
                            className="min-h-10 flex-1 rounded-xl border border-border-warm bg-surface px-3 text-xs font-bold text-navy hover:border-navy"
                          >
                            Batal Lunas
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => requestPayment(p, "lunas")}
                            className="min-h-10 flex-1 rounded-xl bg-navy px-3 text-xs font-bold text-white hover:bg-navy-soft"
                          >
                            Tandai Lunas
                          </button>
                        ))}
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => requestDeleteFunrun(p)}
                        className="min-h-10 rounded-xl border border-red-200 px-3.5 text-xs font-bold text-red-700 hover:bg-red-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tampilan Tabel untuk Layar Tablet/Desktop */}
              <div className="hidden overflow-x-auto rounded-2xl border border-border-warm bg-card md:block">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-border-warm bg-surface text-xs uppercase text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">No Dada</th>
                      <th className="px-4 py-3">Nama Peserta</th>
                      <th className="px-4 py-3">Status / Kelas</th>
                      <th className="px-4 py-3">Pilihan Medali</th>
                      <th className="px-4 py-3">Syarat 5 km &amp; Kesehatan</th>
                      <th className="px-4 py-3">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-warm">
                    {filteredFunrun.slice(0, visibleCount).map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-display text-xl font-extrabold text-navy">
                          {formatBibNumber(p.bib_number)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-navy">{p.full_name}</p>
                          <p className="font-mono text-xs text-ink-muted">
                            Kode: {p.code}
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
                              Data Lama (Wali Kelas)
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
                              Rp13.000 (
                              {p.payment_status === "lunas"
                                ? "Lunas"
                                : "Belum bayar"}
                              )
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
                                  onClick={() => requestPayment(p, "menunggu")}
                                  className="min-h-9 rounded-lg border border-border-warm px-3 text-xs font-semibold text-ink-muted hover:border-navy hover:text-navy"
                                >
                                  Batal Lunas
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={pending}
                                  onClick={() => requestPayment(p, "lunas")}
                                  className="min-h-9 rounded-lg bg-navy px-3 text-xs font-bold text-white hover:bg-navy-soft"
                                >
                                  Tandai Lunas
                                </button>
                              ))}
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => requestDeleteFunrun(p)}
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

              {filteredFunrun.length > visibleCount && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((n) => n + 50)}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-navy bg-card px-5 text-sm font-bold text-navy hover:bg-navy hover:text-white"
                  >
                    Tampilkan 50 Peserta Lagi (sisa{" "}
                    {filteredFunrun.length - visibleCount})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: REKAP PER KELAS */}
      {tab === "rekap-kelas" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-warm bg-surface px-4 py-3">
            <p className="max-w-2xl text-xs leading-relaxed text-ink-muted">
              <strong className="text-navy">Catatan:</strong> Jatah 4 medali
              gratis per kelas diserahkan langsung oleh panitia kepada Wali
              Kelas. Tabel ini memudahkan pengecekan jumlah peserta, pesanan
              medali pribadi Rp13.000, konfirmasi 5 km, dan riwayat penyakit per
              kelas.
            </p>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border-warm bg-card px-3.5 text-xs font-bold text-navy">
              <input
                type="checkbox"
                checked={onlyActiveClass}
                onChange={(e) => setOnlyActiveClass(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
              Hanya kelas yang ada pendaftar
            </label>
          </div>

          {/* Kartu Rekap per Kelas khusus Mobile */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:hidden">
            {classRecap.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-border-warm bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-navy">{row.name}</p>
                  <span className="rounded-full bg-navy px-2.5 py-0.5 text-xs font-bold text-white">
                    {row.total} peserta
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-border-warm pt-2.5 text-xs">
                  <div>
                    <p className="text-ink-muted">Beli Medali</p>
                    <p className="font-semibold text-navy">
                      {row.paidMedals > 0
                        ? `${row.paidMedals} (${row.paidDone} lunas)`
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-ink-muted">Tanpa Medali</p>
                    <p className="font-semibold text-navy">
                      {row.tanpaMedals || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-ink-muted">Siap 5 km</p>
                    <p className="font-semibold text-navy">
                      {row.total > 0 ? `${row.confirmed}/${row.total}` : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-ink-muted">Riwayat Penyakit</p>
                    {row.medicalCount > 0 ? (
                      <span className="inline-flex rounded bg-red-100 px-2 py-0.5 font-bold text-red-900">
                        {row.medicalCount} orang
                      </span>
                    ) : (
                      <p className="font-semibold text-ink-muted">-</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Tabel Rekap per Kelas untuk Desktop */}
          <div className="hidden overflow-x-auto rounded-2xl border border-border-warm bg-card md:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border-warm bg-surface text-xs uppercase text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Total Daftar</th>
                  <th className="px-4 py-3">Beli Medali (Lunas)</th>
                  <th className="px-4 py-3">Tanpa Medali</th>
                  <th className="px-4 py-3">Siap 5 km</th>
                  <th className="px-4 py-3">Riwayat Penyakit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {classRecap.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2.5 font-bold text-navy">
                      {row.name}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-navy">
                      {row.total}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink">
                      {row.paidMedals > 0
                        ? `${row.paidMedals} (${row.paidDone} lunas)`
                        : "-"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted">
                      {row.tanpaMedals || "-"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink">
                      {row.total > 0 ? `${row.confirmed}/${row.total}` : "-"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {row.medicalCount > 0 ? (
                        <span className="rounded bg-red-100 px-2 py-0.5 font-bold text-red-900">
                          {row.medicalCount} orang
                        </span>
                      ) : (
                        <span className="text-ink-muted">-</span>
                      )}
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
          <div className="rounded-xl border border-border-warm bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <strong className="text-navy">Panduan singkat:</strong> Pilih cabang
            lomba di bawah untuk menyaring daftar tim. Periksa daftar anggota
            lalu klik <strong>Diverifikasi</strong> jika data tim sudah sesuai.
          </div>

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
              Belum ada tim terdaftar untuk cabang ini.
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
                            onClick={() => requestTeamStatus(t, st)}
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
                          onClick={() => requestDeleteTeam(t)}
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
        <div className="space-y-4">
          <div className="rounded-xl border border-border-warm bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <strong className="text-navy">Panduan singkat:</strong> Pilih cabang
            lomba di bawah, masukkan skor pertandingan, lalu tekan tombol
            pemenang. Perubahan akan langsung tampil di halaman Bagan publik
            secara otomatis.
          </div>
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
        </div>
      )}

      {/* TAB 5: BUKA / TUTUP PENDAFTARAN (tanpa pengaturan kuota Fun Run) */}
      {tab === "pengaturan" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border-warm bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <strong className="text-navy">Panduan singkat:</strong> Tekan tombol
            hijau <strong>Dibuka</strong> untuk menutup pendaftaran, atau tombol
            merah <strong>Ditutup</strong> untuk membukanya kembali. Setiap
            perubahan akan meminta konfirmasi ulang.
          </div>

          <div className="divide-y divide-border-warm rounded-2xl border border-border-warm bg-card">
            <div className="flex items-center justify-between gap-4 p-5">
              <div>
                <p className="font-bold text-navy">Pendaftaran Fun Run</p>
                <p className="text-xs text-ink-muted">
                  Terbuka untuk seluruh warga SMKN 1 Cianjur. Ditutup Senin, 7
                  Desember pukul 15.00 WIB.
                </p>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => requestToggleFunrun(!settings.funrun_open)}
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
                  onClick={() => requestToggleComp(c, !c.is_open)}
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

      {/* Modal Konfirmasi Kedua untuk Semua Tombol Aksi Admin */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDialog(null);
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border-warm bg-card shadow-2xl">
            <div
              className={`px-5 py-4 text-white ${
                confirmDialog.danger ? "bg-red-800" : "bg-navy"
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/80">
                Konfirmasi Tindakan Admin
              </p>
              <h3
                id="admin-confirm-title"
                className="font-display mt-0.5 text-2xl font-extrabold uppercase tracking-tight"
              >
                {confirmDialog.title}
              </h3>
            </div>
            <div className="px-5 py-4 text-sm leading-relaxed text-ink">
              {confirmDialog.description}
            </div>
            <div className="flex justify-end gap-2.5 border-t border-border-warm bg-surface px-5 py-3.5">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="inline-flex min-h-10 items-center rounded-xl border border-border-warm bg-card px-4 text-xs font-bold text-navy hover:bg-surface-alt"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={runConfirmedAction}
                className={`inline-flex min-h-10 items-center rounded-xl px-4 text-xs font-bold text-white disabled:opacity-60 ${
                  confirmDialog.danger
                    ? "bg-red-700 hover:bg-red-800"
                    : "bg-navy hover:bg-navy-soft"
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
