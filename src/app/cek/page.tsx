import { CekStatusClient } from "@/components/CekStatusClient";

export const metadata = {
  title: "Cek Status Pendaftaran",
};

export default function CekStatusPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-navy">
        Cek Status Pendaftaran
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        Masukkan kode pendaftaran (untuk Fun Run atau Tim) atau nama lengkap
        kamu (untuk Fun Run) untuk melihat nomor dada dan status verifikasi.
      </p>

      <div className="mt-6">
        <CekStatusClient />
      </div>
    </div>
  );
}
