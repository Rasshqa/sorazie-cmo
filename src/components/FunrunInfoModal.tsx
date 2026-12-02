"use client";

import { useEffect } from "react";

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
          {/* Highlight: Pengganti Perwakilan Kelas */}
          <div className="rounded-xl border border-orange-300 bg-brand-soft/80 p-4">
            <p className="font-bold text-navy">
              Menggantikan Perwakilan Kelas yang Berhalangan?
            </p>
            <p className="mt-1.5 text-ink">
              Jika pengurus kelas (Wali Kelas, KM, Sekretaris, atau Bendahara)
              berhalangan dan kamu yang menggantikan:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink">
              <li>
                Tetap isi <strong>Nama Lengkap kamu sendiri</strong>.
              </li>
              <li>
                Pada <strong>Status Peserta</strong>, pilih{" "}
                <strong>jabatan siapa yang kamu gantikan</strong>.
              </li>
            </ul>
            <p className="mt-2 rounded-lg bg-white/80 px-3 py-2 text-xs text-navy">
              <strong>Contoh:</strong> Jika kamu menggantikan KM, pilih status{" "}
              <strong>Ketua kelas</strong>. Jika menggantikan Bendahara, pilih{" "}
              <strong>Bendahara kelas</strong>.
            </p>
          </div>

          {/* 2 Jalur Kuota */}
          <div className="space-y-3">
            <div className="rounded-xl border border-green-200 bg-green-50/70 p-3.5">
              <p className="font-bold text-green-950">
                1. Perwakilan Wajib Kelas (4 Orang/Kelas)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-green-900">
                Wali Kelas, Ketua Kelas, Sekretaris, dan Bendahara (atau
                penggantinya) otomatis mendapat <strong>medali gratis</strong>{" "}
                dari kuota 200 perwakilan kelas.
              </p>
            </div>

            <div className="rounded-xl border border-border-warm bg-surface p-3.5">
              <p className="font-bold text-navy">
                2. Kuota Terbuka (Warga SMKN 1 Cianjur)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Siswa/siswi selain 4 perwakilan kelas, Guru jurusan/mapel, dan
                TU tetap bisa ikut Fun Run. Kamu bebas memilih{" "}
                <strong>gratis tanpa medali</strong> atau{" "}
                <strong>pesan medali (Rp13.000)</strong>.
              </p>
            </div>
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
