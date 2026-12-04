"use client";

import { useEffect } from "react";
import { MEDAL_CONTACT, MEDAL_CONTACT_STAFF } from "@/lib/constants";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function FunrunInfoModal({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="funrun-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border-warm bg-card shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 bg-navy px-5 py-4 text-white sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-orange-300">
              Info Teknis Pendaftaran
            </p>
            <h2
              id="funrun-guide-title"
              className="font-display mt-0.5 text-2xl font-extrabold uppercase tracking-tight text-white"
            >
              Panduan Daftar Fun Run
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-ink sm:px-6">
          {/* Highlight: Tanpa Batas Kuota & 2 Opsi Medali */}
          <div className="rounded-xl border border-orange-300 bg-brand-soft/80 p-4">
            <p className="font-bold text-navy">
              Tanpa Batas Kuota &amp; 2 Pilihan Medali
            </p>
            <p className="mt-1.5 text-ink">
              Fun Run terbuka untuk seluruh warga SMKN 1 Cianjur tanpa batas
              kuota peserta. Di website pendaftaran hanya tersedia 2 pilihan:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink">
              <li>
                <strong>Tanpa medali (Gratis)</strong>, tetap mendapat nomor
                dada &amp; kesempatan doorprize.
              </li>
              <li>
                <strong>Beli medali (Rp13.000)</strong>.
              </li>
            </ul>
          </div>

          {/* Pemberitahuan Jadwal & Aturan DNS */}
          <div className="rounded-xl border border-red-300 bg-red-50/80 p-3.5">
            <p className="font-bold text-red-950">
              Pemberitahuan Jadwal Start &amp; Aturan Keterlambatan (DNS)
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-red-900">
              <li>
                Peserta wajib kumpul pukul <strong>06.00</strong> untuk briefing
                dan pemanasan bersama (lari mulai sekitar pukul{" "}
                <strong>06.15</strong>).
              </li>
              <li>
                Peserta yang terlambat akan <strong>ditinggal</strong> dan harus
                bisa menyusul sendiri.
              </li>
              <li>
                Peserta yang datang lewat pukul <strong>06.45</strong> dianggap{" "}
                <strong>DNS (Did Not Start)</strong>: nomor dada akan dicoret
                dan <strong>tidak berhak mendapat medali maupun doorprize</strong>.
              </li>
            </ul>
          </div>

          {/* Info Jatah 4 Medali Per Kelas */}
          <div className="rounded-xl border border-green-200 bg-green-50/70 p-3.5">
            <p className="font-bold text-green-950">
              Bagaimana dengan Jatah 4 Medali Gratis per Kelas?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-green-900">
              Panitia tetap memberikan jatah <strong>4 medali gratis</strong>{" "}
              untuk setiap kelas, namun diserahkan langsung kepada{" "}
              <strong>Wali Kelas</strong> (pembagiannya diatur langsung oleh
              Wali Kelas, sehingga tidak perlu dipilih di formulir website).
            </p>
          </div>

          {/* Kontak Pembayaran Medali */}
          <div className="rounded-xl border border-border-warm bg-surface p-3.5">
            <p className="font-bold text-navy">Konfirmasi Pembelian Medali</p>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-ink-muted">
              <li>
                <strong>Siswa/siswi:</strong> hubungi{" "}
                <strong className="text-navy">
                  {MEDAL_CONTACT.name} ({MEDAL_CONTACT.displayPhone})
                </strong>
              </li>
              <li>
                <strong>Guru &amp; TU:</strong> hubungi{" "}
                <strong className="text-navy">
                  {MEDAL_CONTACT_STAFF.name} ({MEDAL_CONTACT_STAFF.displayPhone})
                </strong>
              </li>
            </ul>
          </div>

          <p className="text-xs text-ink-muted">
            Setelah berhasil mendaftar, screenshot kartu nomor dada kamu dan
            langsung gabung grup WhatsApp resmi Fun Run.
          </p>
        </div>

        {/* Footer */}
        <div className="border-t border-border-warm bg-surface px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-bright"
          >
            Mengerti, Lanjut Daftar
          </button>
        </div>
      </div>
    </div>
  );
}
