"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { FunrunInfoModal } from "@/components/FunrunInfoModal";
import {
  FUNRUN_CLOSE_AT_MS,
  FUNRUN_CLOSE_LABEL,
  FUNRUN_STATUS_LABEL,
  FUNRUN_STATUS_OPTIONS,
  FUNRUN_WA_GROUP_URL,
  OPERATOR_CONTACT,
  buildMedalWaMessage,
  buildOperatorWaMessage,
  buildWaUrl,
  formatBibNumber,
  getMedalContactForStatus,
  isStaffFunrunStatus,
} from "@/lib/constants";
import type { ClassItem, FunrunStats, FunrunStatus } from "@/lib/supabase/types";
import {
  registerFunrunAction,
  type FunrunActionResult,
} from "@/app/daftar/fun-run/actions";

interface Props {
  classes: ClassItem[];
  stats: FunrunStats;
  connected: boolean;
  formToken: string;
}

export function FunrunForm({ classes, stats, connected, formToken }: Props) {
  const [state, formAction, pending] = useActionState<
    FunrunActionResult | null,
    FormData
  >(registerFunrunAction, null);

  const [status, setStatus] = useState<FunrunStatus>("siswa");
  const [wantMedal, setWantMedal] = useState<"yes" | "no">("no");
  const [hasMedical, setHasMedical] = useState<"no" | "yes">("no");
  const [guideOpen, setGuideOpen] = useState(false);
  const [deadlinePassed, setDeadlinePassed] = useState(false);

  useEffect(() => {
    if (FUNRUN_CLOSE_AT_MS === null) return;
    const remaining = FUNRUN_CLOSE_AT_MS - Date.now();
    if (remaining <= 0) {
      const t = window.setTimeout(() => setDeadlinePassed(true), 0);
      return () => window.clearTimeout(t);
    }
    // Pasang timer otomatis jika batas waktu < 21 hari agar halaman langsung menutup tepat waktu
    if (remaining < 21 * 24 * 60 * 60 * 1000) {
      const t = window.setTimeout(() => setDeadlinePassed(true), remaining);
      return () => window.clearTimeout(t);
    }
  }, []);

  const statusMeta = useMemo(
    () =>
      FUNRUN_STATUS_OPTIONS.find((s) => s.value === status) ??
      FUNRUN_STATUS_OPTIONS[0],
    [status]
  );

  const activeMedalContact = useMemo(
    () => getMedalContactForStatus(status),
    [status]
  );

  const groupedClasses = useMemo(() => {
    const groups: Record<string, ClassItem[]> = { X: [], XI: [], XII: [] };
    for (const c of classes) {
      if (groups[c.grade]) groups[c.grade].push(c);
    }
    return groups;
  }, [classes]);

  const isStaff = isStaffFunrunStatus(status);
  const studentClosed = deadlinePassed && !isStaff;
  const isClosed = !stats.is_open || studentClosed;

  if (state?.ok && state.data) {
    const d = state.data;
    const bib = formatBibNumber(d.bib_number);
    const medalContact = getMedalContactForStatus(d.status);
    const asal = d.class_name
      ? `${FUNRUN_STATUS_LABEL[d.status]} ${d.class_name}`
      : FUNRUN_STATUS_LABEL[d.status];
    const waText = buildMedalWaMessage(d.full_name, asal, medalContact.name);

    return (
      <div className="space-y-6">
        <div
          role="status"
          className="rounded-xl border border-green-300 bg-green-50 p-4 text-sm font-medium text-green-900"
        >
          Pendaftaran berhasil! Simpan atau screenshot kartu nomor dada di bawah
          ini.
        </div>

        {/* Kartu Nomor Dada */}
        <div className="overflow-hidden rounded-2xl bg-navy text-white shadow-sm">
          <div className="flex items-center justify-between bg-brand-bright px-5 py-3">
            <span className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
              Sorazie Fun Run
            </span>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1">
              <Image
                src="/logos/smakzie.png"
                alt="Smakzie"
                width={18}
                height={22}
                className="h-4 w-auto"
              />
              <Image
                src="/logos/mpk.png"
                alt="MPK"
                width={18}
                height={18}
                className="h-4 w-auto"
              />
              <Image
                src="/logos/ziebazoka.png"
                alt="Ziebazoka"
                width={18}
                height={22}
                className="h-4 w-auto"
              />
            </div>
          </div>

          <div className="p-6 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-300">
              Nomor Dada
            </p>
            <p className="font-display mt-1 text-7xl font-extrabold leading-none tracking-tight text-white sm:text-8xl">
              {bib}
            </p>
            <p className="mt-3 text-lg font-bold text-white">{d.full_name}</p>
            <p className="mt-1 text-sm text-slate-300">
              {FUNRUN_STATUS_LABEL[d.status]}
              {d.class_name ? ` | ${d.class_name}` : ""}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-700 pt-4 text-left text-xs">
              <div>
                <p className="text-slate-400">Kode Pendaftaran</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-orange-300">
                  {d.code}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Medali</p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  {d.medal === "berbayar"
                    ? "Beli Rp13.000 (Menunggu)"
                    : d.medal === "gratis"
                      ? "Gratis (kuota kelas)"
                      : "Tanpa medali (Gratis)"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tombol wajib gabung grup WhatsApp Fun Run */}
        <div className="rounded-xl border border-green-300 bg-green-50 p-5 text-sm text-green-950">
          <p className="font-bold">Langkah Terakhir: Gabung Grup WhatsApp Fun Run</p>
          <p className="mt-1 leading-relaxed">
            Semua peserta Fun Run wajib masuk grup WhatsApp resmi untuk info
            pengambilan nomor dada, rute, dan pengumuman doorprize.
          </p>
          <a
            href={FUNRUN_WA_GROUP_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-green-700 px-5 text-sm font-bold text-white transition-colors hover:bg-green-800"
          >
            Gabung Grup WhatsApp Fun Run
          </a>
        </div>

        {d.medal === "berbayar" && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
            <p className="font-bold">Konfirmasi Pembayaran Medali (Rp13.000)</p>
            <p className="mt-1 leading-relaxed">
              Kamu memilih untuk membeli medali. Silakan hubungi{" "}
              <strong>
                {medalContact.name} ({medalContact.displayPhone})
              </strong>{" "}
              agar pesanan medali kamu dicatat dan diverifikasi.
            </p>
            <a
              href={buildWaUrl(medalContact.phone, waText)}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-navy px-5 text-sm font-bold text-white transition-colors hover:bg-navy-soft"
            >
              Hubungi {medalContact.name} via WhatsApp
            </a>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Link
            href="/cek"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-warm bg-card px-5 text-sm font-semibold text-navy hover:bg-surface-alt"
          >
            Buka Halaman Cek Status
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-ink-muted hover:text-navy"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <FunrunInfoModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      <form action={formAction} className="space-y-6">
        <input type="hidden" name="_ft" value={formToken} />
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0"
        />
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-orange-200 bg-brand-soft/60 px-4 py-2.5 text-left text-xs font-semibold text-navy transition-colors hover:bg-brand-soft"
        >
          <span>
            Info ketentuan medali &amp; pendaftaran Fun Run?{" "}
            <strong className="text-brand underline underline-offset-2">
              Lihat panduan
            </strong>
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
        </button>

        {!connected && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          >
            Mode pratinjau lokal: Supabase belum terhubung di <code>.env.local</code>,
            sehingga pengiriman form belum bisa menyimpan data ke database.
          </div>
        )}

        {!stats.is_open && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
          >
            Pendaftaran Fun Run saat ini ditutup oleh panitia.
          </div>
        )}

        {stats.is_open && deadlinePassed && !isStaff && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
          >
            Pendaftaran Fun Run untuk <strong>Siswa/siswi</strong> telah
            otomatis ditutup pada {FUNRUN_CLOSE_LABEL}. Khusus{" "}
            <strong>Guru dan TU</strong> masih dibuka. Silakan pilih status{" "}
            <strong>Guru wali kelas</strong>,{" "}
            <strong>Guru jurusan / mata pelajaran</strong>, atau{" "}
            <strong>TU</strong> di bawah.
          </div>
        )}

        {stats.is_open && deadlinePassed && isStaff && (
          <div
            role="status"
            className="rounded-xl border border-green-300 bg-green-50 p-4 text-sm font-medium text-green-900"
          >
            Perpanjangan khusus <strong>Guru &amp; TU</strong>: pendaftaran
            masih dibuka untuk {statusMeta.label}.
          </div>
        )}

        {state?.error && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
          >
            {state.error}
          </div>
        )}

        {/* Nama Lengkap */}
        <div>
          <label
            htmlFor="full_name"
            className="block text-sm font-bold text-navy"
          >
            Nama Lengkap <span className="text-brand">*</span>
          </label>
          <input
            id="full_name"
            name="full_name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            placeholder="Contoh: Siti Rahmawati"
            disabled={isClosed || pending}
            className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy placeholder:text-ink-muted/60 disabled:opacity-60"
          />
        </div>

        {/* Status */}
        <div>
          <label htmlFor="status" className="block text-sm font-bold text-navy">
            Status Peserta <span className="text-brand">*</span>
          </label>
          <select
            id="status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as FunrunStatus)}
            disabled={!stats.is_open || pending}
            className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy disabled:opacity-60"
          >
            {FUNRUN_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {statusMeta.hint}
          </p>
        </div>

        {/* Kelas (muncul untuk siswa dan guru wali kelas) */}
        {statusMeta.needsClass && (
          <div>
            <label
              htmlFor="class_id"
              className="block text-sm font-bold text-navy"
            >
              Kelas <span className="text-brand">*</span>
            </label>
            <select
              id="class_id"
              name="class_id"
              required
              defaultValue=""
              disabled={isClosed || pending}
              className="mt-1.5 block min-h-12 w-full rounded-xl border border-border-warm bg-surface px-4 text-base text-navy disabled:opacity-60"
            >
              <option value="" disabled>
                Pilih kelas...
              </option>
              {(["X", "XI", "XII"] as const).map((grade) => (
                <optgroup key={grade} label={`Kelas ${grade}`}>
                  {groupedClasses[grade].map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        )}

        {/* Opsi Medali (hanya 2 pilihan: tanpa medali atau beli medali Rp13.000) */}
        <fieldset className="rounded-xl border border-border-warm bg-surface p-4">
          <legend className="px-1 text-sm font-bold text-navy">
            Opsi Medali Fun Run
          </legend>

          <div className="mt-2 space-y-3">
            <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-border-warm bg-card p-3.5">
              <input
                type="radio"
                name="want_medal"
                value="no"
                checked={wantMedal === "no"}
                onChange={() => setWantMedal("no")}
                disabled={isClosed || pending}
                className="mt-1 h-4 w-4 accent-brand"
              />
              <span className="text-sm">
                <span className="block font-bold text-navy">
                  Tanpa medali (Gratis)
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  Tetap mendapatkan nomor dada acak dan berhak ikut undian
                  doorprize.
                </span>
              </span>
            </label>

            <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-border-warm bg-card p-3.5">
              <input
                type="radio"
                name="want_medal"
                value="yes"
                checked={wantMedal === "yes"}
                onChange={() => setWantMedal("yes")}
                disabled={isClosed || pending}
                className="mt-1 h-4 w-4 accent-brand"
              />
              <span className="text-sm">
                <span className="block font-bold text-navy">
                  Beli medali (Rp13.000)
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  Konfirmasi pembayaran ke{" "}
                  <strong>
                    {activeMedalContact.name} ({activeMedalContact.displayPhone})
                  </strong>{" "}
                  setelah mendaftar.
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        {/* 4 Syarat & Ketentuan Fun Run 5km */}
        <fieldset className="rounded-xl border border-border-warm bg-surface p-4">
          <legend className="px-1 text-sm font-bold text-navy">
            Syarat &amp; Ketentuan Fun Run 5 km{" "}
            <span className="text-brand">*</span>
          </legend>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Dengan kuota Fun Run bertambah, ada beberapa syarat dan ketentuan
            yang perlu diperhatikan:
          </p>

          <div className="mt-3 space-y-3">
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border-warm bg-card p-3">
              <input
                type="checkbox"
                name="ready_5km"
                required
                disabled={isClosed || pending}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
              />
              <span className="text-sm leading-snug text-navy">
                <strong>1.</strong> Apakah siap mengikuti Fun Run 5 km?{" "}
                <span className="font-semibold text-green-800">(Ya, siap)</span>
              </span>
            </label>

            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border-warm bg-card p-3">
              <input
                type="checkbox"
                name="ready_pace9"
                required
                disabled={isClosed || pending}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
              />
              <span className="text-sm leading-snug text-navy">
                <strong>2.</strong> Siap mengikuti dengan kecepatan{" "}
                <strong>pace 9 per kilometer</strong>.
              </span>
            </label>

            <div className="rounded-lg border border-border-warm bg-card p-3">
              <p className="text-sm font-medium text-navy">
                <strong>3.</strong> Apakah memiliki riwayat penyakit?{" "}
                <span className="text-brand">*</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm text-navy">
                  <input
                    type="radio"
                    name="has_medical_history"
                    value="no"
                    checked={hasMedical === "no"}
                    onChange={() => setHasMedical("no")}
                    disabled={isClosed || pending}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Tidak ada</span>
                </label>
                <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm text-navy">
                  <input
                    type="radio"
                    name="has_medical_history"
                    value="yes"
                    checked={hasMedical === "yes"}
                    onChange={() => setHasMedical("yes")}
                    disabled={isClosed || pending}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>Ada</span>
                </label>
              </div>
              {hasMedical === "yes" && (
                <div className="mt-2.5">
                  <label
                    htmlFor="medical_history_note"
                    className="block text-xs font-semibold text-ink-muted"
                  >
                    Sebutkan riwayat penyakit (untuk antisipasi panitia &amp;
                    tim medis) <span className="text-brand">*</span>
                  </label>
                  <input
                    id="medical_history_note"
                    name="medical_history_note"
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    placeholder="Contoh: Asma ringan, maag, alergi dingin..."
                    disabled={isClosed || pending}
                    className="mt-1 block min-h-11 w-full rounded-lg border border-border-warm bg-surface px-3 text-sm text-navy placeholder:text-ink-muted/60"
                  />
                </div>
              )}
            </div>

            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border-warm bg-card p-3">
              <input
                type="checkbox"
                name="ready_schedule"
                required
                disabled={isClosed || pending}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
              />
              <span className="text-sm leading-snug text-navy">
                <strong>4.</strong> Siap hadir dan berkumpul tepat pukul{" "}
                <strong>06.00 pagi</strong> (briefing &amp; pemanasan).
              </span>
            </label>
          </div>
        </fieldset>

        {/* Persetujuan Syarat & Ketentuan */}
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-orange-200 bg-brand-soft/60 p-4">
          <input
            type="checkbox"
            name="agree_terms"
            required
            disabled={isClosed || pending}
            className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
          />
          <span className="text-xs font-semibold leading-relaxed text-navy">
            Saya menyatakan data yang diisi benar serta menyetujui seluruh
            syarat &amp; ketentuan Fun Run Sorazie (termasuk kesiapan fisik /
            riwayat penyakit, ketentuan medali, dan jadwal kehadiran pukul 06.00
            pagi). <span className="text-brand">*</span>
          </span>
        </label>

        <button
          type="submit"
          disabled={isClosed || pending}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand px-6 text-base font-bold text-white transition-colors hover:bg-brand-bright disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Memproses Nomor Dada..." : "Daftar & Ambil Nomor Dada Acak"}
        </button>

        <p className="text-center text-xs text-ink-muted">
          Ada kendala teknis saat mendaftar? Hubungi{" "}
          <a
            href={buildWaUrl(
              OPERATOR_CONTACT.phone,
              buildOperatorWaMessage("pendaftaran Fun Run")
            )}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-navy underline underline-offset-2 hover:text-brand"
          >
            Operator ({OPERATOR_CONTACT.displayPhone})
          </a>
          .
        </p>
      </form>
    </>
  );
}
