"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { FunrunInfoModal } from "@/components/FunrunInfoModal";
import {
  FUNRUN_STATUS_LABEL,
  FUNRUN_STATUS_OPTIONS,
  FUNRUN_WA_GROUP_URL,
  MEDAL_CONTACT,
  OPERATOR_CONTACT,
  buildMedalWaMessage,
  buildOperatorWaMessage,
  buildWaUrl,
  formatBibNumber,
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
}

export function FunrunForm({ classes, stats, connected }: Props) {
  const [state, formAction, pending] = useActionState<
    FunrunActionResult | null,
    FormData
  >(registerFunrunAction, null);

  const [status, setStatus] = useState<FunrunStatus>("siswa");
  const [wantMedal, setWantMedal] = useState<"yes" | "no">("no");
  const [guideOpen, setGuideOpen] = useState(true);

  const statusMeta = useMemo(
    () => FUNRUN_STATUS_OPTIONS.find((s) => s.value === status)!,
    [status]
  );

  const groupedClasses = useMemo(() => {
    const groups: Record<string, ClassItem[]> = { X: [], XI: [], XII: [] };
    for (const c of classes) {
      if (groups[c.grade]) groups[c.grade].push(c);
    }
    return groups;
  }, [classes]);

  const freeRemaining = Math.max(0, stats.free_quota - stats.free_registered);
  const openRemaining = Math.max(0, stats.open_quota - stats.open_registered);
  const selectedPoolFull =
    connected &&
    (statusMeta.freeMedal ? freeRemaining <= 0 : openRemaining <= 0);
  const isClosed = !stats.is_open || selectedPoolFull;

  if (state?.ok && state.data) {
    const d = state.data;
    const bib = formatBibNumber(d.bib_number);
    const asal = d.class_name
      ? `perwakilan kelas ${d.class_name}`
      : FUNRUN_STATUS_LABEL[d.status];
    const waText = buildMedalWaMessage(d.full_name, asal);

    return (
      <div className="space-y-6">
        <div
          role="status"
          className="rounded-xl border border-green-300 bg-green-50 p-4 text-sm font-medium text-green-900"
        >
          Pendaftaran berhasil. Simpan atau screenshot kartu nomor dada di bawah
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
                  {d.medal === "gratis"
                    ? "Gratis (kuota kelas)"
                    : d.medal === "berbayar"
                      ? "Pesan Rp13.000 (Menunggu)"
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
            pengambilan nomor dada, rute 9 pos, dan pengumuman doorprize.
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
              Kamu memilih untuk memesan medali. Silakan hubungi panitia{" "}
              <strong>
                {MEDAL_CONTACT.name} ({MEDAL_CONTACT.displayPhone})
              </strong>{" "}
              agar pesanan medali kamu dicatat dan diverifikasi.
            </p>
            <a
              href={buildWaUrl(MEDAL_CONTACT.phone, waText)}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-navy px-5 text-sm font-bold text-white transition-colors hover:bg-navy-soft"
            >
              Hubungi {MEDAL_CONTACT.name} via WhatsApp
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
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-orange-200 bg-brand-soft/60 px-4 py-2.5 text-left text-xs font-semibold text-navy transition-colors hover:bg-brand-soft"
        >
          <span>
            Baru pertama daftar atau menggantikan perwakilan kelas?{" "}
            <strong className="text-brand underline underline-offset-2">
              Lihat panduan teknis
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

      {isClosed && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          {!stats.is_open
            ? "Pendaftaran Fun Run saat ini ditutup oleh panitia."
            : statusMeta.freeMedal
              ? "Kuota 200 perwakilan kelas (4 orang/kelas) sudah penuh."
              : "Kuota terbuka untuk warga SMKN 1 Cianjur sudah penuh. Jika kamu perwakilan wajib kelas (Wali Kelas, KM, Sekretaris, atau Bendahara), pilih status perwakilan di bawah."}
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
          {statusMeta.hint} Jika kamu menggantikan perwakilan kelas yang
          berhalangan, pilih status sesuai jabatan yang digantikan.
        </p>
      </div>

      {/* Kelas (muncul untuk wali kelas, pengurus kelas, siswa) */}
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

      {/* Opsi Medali (hanya muncul untuk kuota terbuka; 200 perwakilan kelas otomatis medali gratis) */}
      {!statusMeta.freeMedal && (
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
                  Tidak perlu medali (Gratis)
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  Tetap mendapatkan nomor dada acak dan berhak ikut undian
                  doorprize jika menyelesaikan 9 pos.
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
                  Ingin medali (Rp13.000)
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  Setelah mendaftar, hubungi panitia{" "}
                  <strong>
                    {MEDAL_CONTACT.name} ({MEDAL_CONTACT.displayPhone})
                  </strong>{" "}
                  untuk konfirmasi pembayaran medali.
                </span>
              </span>
            </label>

            {wantMedal === "yes" && (
              <div className="rounded-lg bg-brand-soft px-3.5 py-2.5 text-xs leading-relaxed text-navy">
                Nomor kontak pembayaran medali:{" "}
                <a
                  href={buildWaUrl(MEDAL_CONTACT.phone, buildMedalWaMessage())}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-brand underline"
                >
                  {MEDAL_CONTACT.displayPhone} ({MEDAL_CONTACT.name})
                </a>
                . Tombol WhatsApp dengan template pesan otomatis akan muncul
                setelah form dikirim.
              </div>
            )}
          </div>
        </fieldset>
      )}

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
