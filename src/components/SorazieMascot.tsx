"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type MascotPose = "wave" | "cheer" | "run" | "jump" | "fist" | "thumbs";

const POSE_SRC: Record<MascotPose, string> = {
  wave: "/mascot/wave.webp",
  cheer: "/mascot/cheer.webp",
  run: "/mascot/run.webp",
  jump: "/mascot/jump.webp",
  fist: "/mascot/fist.webp",
  thumbs: "/mascot/thumbs.webp",
};

const POSE_ANIM: Record<MascotPose, string> = {
  wave: "animate-mascot-idle",
  cheer: "animate-mascot-cheer",
  run: "animate-mascot-run",
  jump: "animate-mascot-jump",
  fist: "animate-mascot-cheer",
  thumbs: "animate-mascot-idle",
};

const HERO_SEQUENCE: { pose: MascotPose; line: string }[] = [
  { pose: "wave", line: "Halo akang teteh! Selamat datang di Sorazie!" },
  { pose: "run", line: "Ayo daftar Fun Run 5 km, tanpa batas kuota!" },
  { pose: "cheer", line: "Semangat Class Meeting SMKN 1 Cianjur!" },
  { pose: "thumbs", line: "Sudah daftar? Konfirmasi 5 km di menu Cek Status!" },
  { pose: "fist", line: "Jangan lupa hadir tepat pukul 06.00 pagi ya!" },
];

/**
 * Maskot interaktif utama di Hero Beranda (6 pose asli Sorazie, animasi 60fps GPU).
 */
export function SorazieMascotHero() {
  const [idx, setIdx] = useState(0);
  const [jumping, setJumping] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % HERO_SEQUENCE.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, []);

  const active = HERO_SEQUENCE[idx];
  const displayPose: MascotPose = jumping ? "jump" : active.pose;

  function handleTap() {
    setJumping(true);
    setIdx((prev) => (prev + 1) % HERO_SEQUENCE.length);
    window.setTimeout(() => setJumping(false), 720);
  }

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Balon bicara interaktif */}
      <div
        role="status"
        aria-live="polite"
        className="relative mb-2 max-w-[240px] rounded-2xl border border-orange-200 bg-white px-3.5 py-2 text-center text-xs font-bold leading-snug text-navy shadow-sm sm:max-w-[260px]"
      >
        {jumping ? "Yeay! Semangat Sorazie!" : active.line}
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-orange-200 bg-white"
        />
      </div>

      {/* Karakter Maskot Interaktif */}
      <button
        type="button"
        onClick={handleTap}
        aria-label="Sapa maskot Sorazie"
        className="group relative flex flex-col items-center rounded-3xl p-2 focus-visible:outline-2 focus-visible:outline-brand-bright"
      >
        {/* Bintang kilau ringan (CSS pure, 0 beban JS) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="animate-mascot-sparkle pointer-events-none absolute -top-1 left-2 h-4 w-4 text-amber-500"
          fill="currentColor"
        >
          <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          style={{ animationDelay: "0.9s" }}
          className="animate-mascot-sparkle pointer-events-none absolute right-1 top-6 h-3.5 w-3.5 text-brand-bright"
          fill="currentColor"
        >
          <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
        </svg>

        <div
          key={jumping ? "jump" : displayPose}
          className={`relative h-40 w-40 transition-transform duration-200 group-hover:scale-105 group-active:scale-95 sm:h-48 sm:w-48 ${POSE_ANIM[displayPose]}`}
        >
          <Image
            src={POSE_SRC[displayPose]}
            alt="Maskot Sorazie SMKN 1 Cianjur"
            width={220}
            height={220}
            priority
            className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(22,35,59,0.16)]"
          />
        </div>

        {/* Bayangan tanah dinamis */}
        <div
          aria-hidden="true"
          className="animate-mascot-shadow -mt-2 h-3 w-24 rounded-full bg-navy/25 blur-[2px]"
        />
        <span className="mt-2 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand shadow-2xs">
          Ketuk Maskot
        </span>
      </button>
    </div>
  );
}

/**
 * Maskot kontekstual untuk halaman Fun Run, kartu sukses, atau header kecil.
 */
export function SorazieMascotInline({
  pose = "run",
  caption,
  size = "md",
}: {
  pose?: MascotPose;
  caption?: string;
  size?: "sm" | "md";
}) {
  const [jumping, setJumping] = useState(false);
  const currentPose: MascotPose = jumping ? "jump" : pose;
  const dim = size === "sm" ? "h-16 w-16" : "h-24 w-24 sm:h-28 sm:w-28";

  return (
    <button
      type="button"
      onClick={() => {
        setJumping(true);
        window.setTimeout(() => setJumping(false), 720);
      }}
      aria-label="Maskot Sorazie"
      className="group inline-flex flex-col items-center select-none"
    >
      <div
        key={jumping ? "jump-tap" : currentPose}
        className={`${dim} ${POSE_ANIM[currentPose]} transition-transform group-active:scale-95`}
      >
        <Image
          src={POSE_SRC[currentPose]}
          alt="Maskot Sorazie"
          width={220}
          height={220}
          className="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(22,35,59,0.16)]"
        />
      </div>
      {caption && (
        <span className="mt-1 text-[11px] font-bold text-navy">{caption}</span>
      )}
    </button>
  );
}

const CONTEXT_TIPS: { match: string; pose: MascotPose; tips: string[] }[] = [
  {
    match: "/daftar/fun-run",
    pose: "run",
    tips: [
      "Isi data dengan jujur & siap hadir pukul 06.00 pagi!",
      "Pendaftaran Fun Run ditutup Senin, 7 Des jam 15.00 WIB.",
      "Setelah daftar, langsung gabung grup WA Fun Run ya!",
    ],
  },
  {
    match: "/cek",
    pose: "thumbs",
    tips: [
      "Sudah punya nomor dada? Klik Lengkapi Konfirmasi 5 km!",
      "Nomor dada dan pembayaran lunas kamu tetap aman.",
      "Bisa cari pakai nama lengkap atau kode 8 digit.",
    ],
  },
  {
    match: "/bagan",
    pose: "cheer",
    tips: [
      "Bagan pertandingan update otomatis secara realtime!",
      "Ayo dukung tim jurusan kamu sampai final!",
    ],
  },
  {
    match: "/daftar/",
    pose: "fist",
    tips: [
      "Tim berlaku per angkatan per jurusan (bukan per kelas).",
      "Setelah daftar, bagikan link grup WA ke rekan tim!",
    ],
  },
];

/**
 * Maskot pendamping mini di pojok kanan bawah (ringan, bisa disembunyikan, tidak tampil di /ziebazoka).
 */
export function SorazieMascotBuddy() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [jumping, setJumping] = useState(false);

  // Sembunyikan di halaman admin (/ziebazoka) dan di beranda (sudah ada Hero Mascot besar)
  if (pathname.startsWith("/ziebazoka") || pathname === "/" || hidden) {
    return null;
  }

  const ctx = CONTEXT_TIPS.find((c) => pathname.startsWith(c.match)) ?? {
    pose: "wave" as MascotPose,
    tips: [
      "Butuh bantuan? Tekan ikon tanda tanya (?) di kanan atas!",
      "Semangat mengikuti Sorazie Class Meeting!",
    ],
  };

  const currentPose: MascotPose = jumping ? "jump" : ctx.pose;
  const currentTip = ctx.tips[tipIndex % ctx.tips.length];

  function handleTapBuddy() {
    setJumping(true);
    setBubbleOpen(true);
    setTipIndex((i) => i + 1);
    window.setTimeout(() => setJumping(false), 700);
  }

  return (
    <div className="fixed bottom-3 right-3 z-30 flex flex-col items-end sm:bottom-5 sm:right-5">
      {bubbleOpen && (
        <div className="mb-2 flex max-w-[220px] items-start gap-2 rounded-2xl border border-orange-200 bg-white p-3 text-xs font-semibold leading-snug text-navy shadow-lg">
          <span>{currentTip}</span>
          <button
            type="button"
            onClick={() => setBubbleOpen(false)}
            aria-label="Tutup pesan maskot"
            className="shrink-0 rounded p-0.5 text-ink-muted hover:text-navy"
          >
            ×
          </button>
        </div>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => setHidden(true)}
          aria-label="Sembunyikan maskot"
          title="Sembunyikan maskot"
          className="absolute -right-1 -top-1 z-10 inline-flex h-5 w-5 items-center justify-center rounded-full border border-border-warm bg-white text-[11px] font-bold text-ink-muted shadow-xs hover:text-navy"
        >
          ×
        </button>
        <button
          type="button"
          onClick={handleTapBuddy}
          aria-label="Interaksi dengan maskot Sorazie"
          className="flex h-16 w-16 items-center justify-center rounded-full border border-orange-200/80 bg-white/95 p-1 shadow-md backdrop-blur-xs transition-transform hover:scale-105 active:scale-95 sm:h-18 sm:w-18"
        >
          <div
            key={jumping ? "buddy-jump" : currentPose}
            className={`h-14 w-14 sm:h-16 sm:w-16 ${POSE_ANIM[currentPose]}`}
          >
            <Image
              src={POSE_SRC[currentPose]}
              alt="Maskot Sorazie"
              width={220}
              height={220}
              className="h-full w-full object-contain"
            />
          </div>
        </button>
      </div>
    </div>
  );
}
