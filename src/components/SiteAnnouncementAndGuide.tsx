"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  MEDAL_CONTACT,
  MEDAL_CONTACT_STAFF,
  OPERATOR_CONTACT,
  buildOperatorWaMessage,
  buildWaUrl,
} from "@/lib/constants";

const NOTICE_KEY = "sorazie_notice_ack_v1";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

function subscribeNoop() {
  return () => {};
}

function getServerAckSnapshot(): boolean {
  return true;
}

function getClientAckSnapshot(): boolean {
  try {
    if (typeof document !== "undefined") {
      if (document.cookie.includes(`${NOTICE_KEY}=1`)) return true;
    }
    if (typeof window !== "undefined") {
      if (window.localStorage.getItem(NOTICE_KEY) === "1") return true;
    }
  } catch {
    // Abaikan jika storage diblokir browser
  }
  return false;
}

function saveNoticeAck() {
  try {
    document.cookie = `${NOTICE_KEY}=1; max-age=${COOKIE_MAX_AGE}; path=/; SameSite=Lax`;
  } catch {
    // Abaikan
  }
  try {
    window.localStorage.setItem(NOTICE_KEY, "1");
  } catch {
    // Abaikan
  }
}

function AnnouncementContent() {
  return (
    <div className="space-y-3.5 text-sm leading-relaxed text-ink">
      <p className="text-xs leading-relaxed text-ink-muted">
        Assalamualaikum warahmatullahi wabarakatuh. Sehubungan dengan adanya
        pembaruan ketentuan Fun Run Sorazie, mohon baca dan pahami informasi
        berikut dengan baik:
      </p>

      <div className="rounded-xl border border-orange-200 bg-brand-soft/60 p-3.5">
        <p className="font-bold text-navy">1. Tentang Medali &amp; Kuota</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink">
          <li>
            Jatah <strong>4 medali gratis per kelas</strong> diatur langsung
            oleh <strong>Wali Kelas</strong>. Silakan berkoordinasi dengan Wali
            Kelas apakah diberikan kepada siswa tertentu atau menjadi aset
            kelas/jurusan.
          </li>
          <li>
            Karena antusiasme peserta sangat tinggi, pendaftaran Fun Run dibuka{" "}
            <strong>tanpa batas kuota peserta</strong>.
          </li>
          <li>
            Jika ingin mendapatkan medali secara <strong>pribadi</strong>,
            dikenakan biaya <strong>Rp13.000</strong>.
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-border-warm bg-surface p-3.5">
        <p className="font-bold text-navy">2. Batas Pendaftaran Fun Run</p>
        <p className="mt-1 text-xs leading-relaxed text-ink">
          Website pendaftaran sudah diperbarui sesuai ketentuan terbaru.
          Pendaftaran Fun Run akan ditutup pada{" "}
          <strong>Senin, 7 Desember pukul 15.00 WIB</strong>.
        </p>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
        <p className="font-bold text-navy">
          3. Wajib Konfirmasi Ulang di Menu Cek Status (Bagi yang Sudah Punya
          Nomor Dada)
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink">
          <li>
            Peserta yang sudah mendapatkan nomor dada{" "}
            <strong>tidak perlu mendaftar ulang</strong> dan{" "}
            <strong>nomor dada tetap sama</strong>.
          </li>
          <li>
            Buka menu <strong>Cek Status</strong>, cari nama atau kode
            pendaftaran kamu, lalu klik <strong>Lengkapi Konfirmasi 5 km</strong>{" "}
            untuk mengisi ketentuan tambahan serta memastikan pilihan medali
            (beli medali atau tanpa medali) dengan jujur.
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-green-200 bg-green-50/70 p-3.5">
        <p className="font-bold text-green-950">
          4. Bagi yang Sudah Membayar Medali
        </p>
        <p className="mt-1 text-xs leading-relaxed text-green-900">
          Data pembayaran yang sudah lunas <strong>aman</strong> dan tidak perlu
          membayar ulang. Tetap lakukan konfirmasi ketentuan 5 km di menu{" "}
          <strong>Cek Status</strong> agar pendataan di website lengkap.
        </p>
      </div>

      <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
        <p className="font-bold text-red-950">
          5. Tentang Riwayat Penyakit &amp; Pengembalian Dana
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-red-900">
          <li>
            Bagi peserta yang memiliki riwayat penyakit dan tidak mampu
            mengikuti lari 5 km, <strong>sebaiknya tidak ikut serta</strong>{" "}
            demi keselamatan dan kesehatan diri sendiri.
          </li>
          <li>
            Jika sudah membayar medali tetapi tidak jadi ikut,{" "}
            <strong>uang akan dikembalikan</strong>. Lengkapi dulu konfirmasi di
            menu <strong>Cek Status</strong>, lalu hubungi{" "}
            <strong>
              {MEDAL_CONTACT.name} ({MEDAL_CONTACT.displayPhone})
            </strong>{" "}
            untuk siswa/siswi atau{" "}
            <strong>
              {MEDAL_CONTACT_STAFF.name} ({MEDAL_CONTACT_STAFF.displayPhone})
            </strong>{" "}
            untuk guru &amp; TU.
          </li>
        </ul>
      </div>

      <p className="text-xs leading-relaxed text-ink-muted">
        Peraturan lengkap setiap cabang lomba dapat dibaca pada halaman{" "}
        <strong>Ketentuan</strong> di website ini maupun pengumuman resmi
        panitia OSIS/MPK. Wassalamualaikum warahmatullahi wabarakatuh.
      </p>
    </div>
  );
}

type GuideTab = "pengumuman" | "funrun" | "tim" | "kontak";

export function SiteAnnouncementAndGuide() {
  const pathname = usePathname();
  const isAcked = useSyncExternalStore(
    subscribeNoop,
    getClientAckSnapshot,
    getServerAckSnapshot
  );

  const [dismissed, setDismissed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<GuideTab>("pengumuman");

  const isAdminRoute = pathname.startsWith("/ziebazoka");
  const showAnnouncement = !isAdminRoute && !isAcked && !dismissed;

  useEffect(() => {
    if (!showAnnouncement && !helpOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (helpOpen) setHelpOpen(false);
        else if (showAnnouncement) {
          saveNoticeAck();
          setDismissed(true);
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showAnnouncement, helpOpen]);

  function handleDismissAnnouncement() {
    saveNoticeAck();
    setDismissed(true);
  }

  return (
    <>
      {/* Tombol ikon tanda tanya (?) untuk panduan lengkap website */}
      <button
        type="button"
        onClick={() => {
          setHelpTab("pengumuman");
          setHelpOpen(true);
        }}
        aria-label="Panduan lengkap penggunaan website"
        title="Panduan Website & Pengumuman"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-warm bg-card text-navy transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <path d="M12 17h.01" />
        </svg>
      </button>

      {/* POPUP 1: Pengumuman Pembukaan Website (Portal ke document.body agar tidak terpotong backdrop-filter header) */}
      {showAnnouncement &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-navy/75 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="site-announcement-title"
          >
            <div className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border-warm bg-card shadow-2xl">
              <div className="shrink-0 bg-navy px-5 py-4 text-white sm:px-6">
                <p className="text-[11px] font-bold uppercase tracking-widest text-orange-300">
                  Pemberitahuan Resmi Panitia Sorazie
                </p>
                <h2
                  id="site-announcement-title"
                  className="font-display mt-0.5 text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl"
                >
                  Perubahan Ketentuan Fun Run
                </h2>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
                <AnnouncementContent />
              </div>

              <div className="shrink-0 border-t border-border-warm bg-surface px-5 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={handleDismissAnnouncement}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-bright"
                >
                  Mengerti &amp; Tutup Pengumuman
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* POPUP 2: Panduan Lengkap Website (dari tombol ikon ?, Portal ke document.body) */}
      {helpOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-navy/70 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="site-guide-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setHelpOpen(false);
            }}
          >
            <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border-warm bg-card shadow-2xl">
              <div className="flex shrink-0 items-start justify-between gap-3 bg-navy px-5 py-4 text-white sm:px-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-orange-300">
                    Pusat Bantuan Sorazie
                  </p>
                  <h2
                    id="site-guide-title"
                    className="font-display mt-0.5 text-2xl font-extrabold uppercase tracking-tight text-white"
                  >
                    Panduan Lengkap Website
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  aria-label="Tutup panduan website"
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

              {/* Tab navigasi panduan */}
              <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-border-warm bg-surface px-4 py-2.5 sm:px-6">
                {(
                  [
                    { id: "pengumuman", label: "Pengumuman Terbaru" },
                    { id: "funrun", label: "Cara Daftar Fun Run" },
                    { id: "tim", label: "Lomba Tim & Bagan" },
                    { id: "kontak", label: "Kontak Panitia" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHelpTab(t.id)}
                    className={`min-h-9 shrink-0 rounded-lg px-3 text-xs font-bold transition-colors ${
                      helpTab === t.id
                        ? "bg-navy text-white"
                        : "border border-border-warm bg-card text-ink-muted hover:text-navy"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Isi Tab */}
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                {helpTab === "pengumuman" && <AnnouncementContent />}

                {helpTab === "funrun" && (
                  <div className="space-y-4 text-sm leading-relaxed text-ink">
                    <div className="rounded-xl border border-border-warm bg-surface p-4">
                      <p className="font-bold text-navy">
                        A. Untuk Pendaftar Baru Fun Run
                      </p>
                      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
                        <li>
                          Buka menu <strong>Fun Run</strong> lalu isi Nama
                          Lengkap, Status Peserta, dan Kelas.
                        </li>
                        <li>
                          Pilih opsi medali:{" "}
                          <strong>Tanpa medali (Gratis)</strong> atau{" "}
                          <strong>Beli medali (Rp13.000)</strong>.
                        </li>
                        <li>
                          Isi 4 syarat kesiapan Fun Run 5 km (siap 5 km, pace
                          9/km, riwayat penyakit, dan siap hadir pukul 06.00
                          pagi).
                        </li>
                        <li>
                          Klik{" "}
                          <strong>Daftar &amp; Ambil Nomor Dada Acak</strong>.
                          Screenshot kartu nomor dada dan langsung klik tombol{" "}
                          <strong>Gabung Grup WhatsApp Fun Run</strong>.
                        </li>
                        <li>
                          Jika memilih beli medali, klik tombol WhatsApp yang
                          muncul untuk konfirmasi ke panitia.
                        </li>
                      </ol>
                    </div>

                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                      <p className="font-bold text-navy">
                        B. Untuk Peserta yang Sudah Punya Nomor Dada (Konfirmasi
                        Ulang)
                      </p>
                      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
                        <li>
                          Jangan daftar ulang. Buka menu{" "}
                          <strong>Cek Status</strong>.
                        </li>
                        <li>
                          Masukkan <strong>Nama Lengkap</strong> atau{" "}
                          <strong>Kode Pendaftaran</strong> kamu, lalu klik Cari
                          Data.
                        </li>
                        <li>
                          Klik tombol <strong>Lengkapi Konfirmasi 5 km</strong>,
                          isi 4 pertanyaan ketentuan tambahan serta pilihan
                          medali, lalu klik <strong>Simpan Konfirmasi</strong>.
                        </li>
                        <li>
                          Nomor dada dan status pembayaran yang sudah lunas
                          tetap aman.
                        </li>
                      </ol>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href="/daftar/fun-run"
                        onClick={() => setHelpOpen(false)}
                        className="inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-xs font-bold text-white hover:bg-brand-bright"
                      >
                        Buka Form Fun Run
                      </Link>
                      <Link
                        href="/cek"
                        onClick={() => setHelpOpen(false)}
                        className="inline-flex min-h-10 items-center rounded-lg border border-navy px-4 text-xs font-bold text-navy hover:bg-surface-alt"
                      >
                        Buka Cek Status
                      </Link>
                    </div>
                  </div>
                )}

                {helpTab === "tim" && (
                  <div className="space-y-4 text-sm leading-relaxed text-ink">
                    <div className="rounded-xl border border-border-warm bg-surface p-4">
                      <p className="font-bold text-navy">
                        Cara Mendaftar Lomba Tim
                      </p>
                      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
                        <li>
                          Pendaftaran tim berlaku{" "}
                          <strong>per angkatan per jurusan</strong> (X, XI, XII
                          untuk PS, TJKT, PPLG, MPLB, AKKUL), bukan per kelas.
                        </li>
                        <li>
                          Di Beranda, pilih cabang lomba lalu klik{" "}
                          <strong>Daftar Tim</strong>.
                        </li>
                        <li>
                          Isi data perwakilan (kapten/penanggung jawab) dan nama
                          seluruh anggota tim sesuai batas minimal &amp;
                          maksimal pemain.
                        </li>
                        <li>
                          Setelah berhasil, simpan kode tim, klik{" "}
                          <strong>Gabung Grup WA</strong> cabang lomba, lalu
                          gunakan tombol <strong>Bagikan ke Rekan Tim</strong>{" "}
                          agar teman satu tim langsung masuk grup.
                        </li>
                      </ol>
                    </div>

                    <div className="rounded-xl border border-border-warm bg-surface p-4">
                      <p className="font-bold text-navy">
                        Cara Memantau Bagan Pertandingan Realtime
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                        Buka menu <strong>Bagan</strong> dan pilih cabang lomba.
                        Bagan sistem gugur 15 tim (termasuk 1 Golden Ticket dan
                        perebutan Juara 3) akan diperbarui langsung secara
                        realtime oleh panitia tanpa perlu refresh halaman.
                      </p>
                    </div>

                    <Link
                      href="/bagan"
                      onClick={() => setHelpOpen(false)}
                      className="inline-flex min-h-10 items-center rounded-lg bg-navy px-4 text-xs font-bold text-white hover:bg-navy-soft"
                    >
                      Lihat Bagan Pertandingan
                    </Link>
                  </div>
                )}

                {helpTab === "kontak" && (
                  <div className="space-y-3 text-sm text-ink">
                    <a
                      href={buildWaUrl(MEDAL_CONTACT.phone)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-14 items-center justify-between rounded-xl border border-border-warm bg-surface px-4 py-3 hover:border-navy"
                    >
                      <div>
                        <p className="font-bold text-navy">
                          Konfirmasi &amp; Refund Medali Siswa/i
                        </p>
                        <p className="text-xs text-ink-muted">
                          {MEDAL_CONTACT.name} ({MEDAL_CONTACT.displayPhone})
                        </p>
                      </div>
                      <span className="text-xs font-bold text-brand">
                        WhatsApp
                      </span>
                    </a>

                    <a
                      href={buildWaUrl(MEDAL_CONTACT_STAFF.phone)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-14 items-center justify-between rounded-xl border border-border-warm bg-surface px-4 py-3 hover:border-navy"
                    >
                      <div>
                        <p className="font-bold text-navy">
                          Konfirmasi &amp; Refund Medali Guru &amp; TU
                        </p>
                        <p className="text-xs text-ink-muted">
                          {MEDAL_CONTACT_STAFF.name} (
                          {MEDAL_CONTACT_STAFF.displayPhone})
                        </p>
                      </div>
                      <span className="text-xs font-bold text-brand">
                        WhatsApp
                      </span>
                    </a>

                    <a
                      href={buildWaUrl(
                        OPERATOR_CONTACT.phone,
                        buildOperatorWaMessage()
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-14 items-center justify-between rounded-xl border border-border-warm bg-surface px-4 py-3 hover:border-navy"
                    >
                      <div>
                        <p className="font-bold text-navy">
                          Kendala Teknis Website
                        </p>
                        <p className="text-xs text-ink-muted">
                          {OPERATOR_CONTACT.name} (
                          {OPERATOR_CONTACT.displayPhone})
                        </p>
                      </div>
                      <span className="text-xs font-bold text-brand">
                        WhatsApp
                      </span>
                    </a>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-border-warm bg-surface px-5 py-3.5 text-right sm:px-6">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-5 text-xs font-bold text-white hover:bg-navy-soft"
                >
                  Tutup Panduan
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
