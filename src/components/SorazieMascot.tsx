"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type MascotPose = "wave" | "cheer" | "run" | "jump" | "fist" | "thumbs";
type FrameKey = MascotPose | "wave-closed" | "wave-blink";

const FRAME_SRC: Record<FrameKey, string> = {
  wave: "/mascot/wave.webp",
  "wave-closed": "/mascot/wave-closed.webp",
  "wave-blink": "/mascot/wave-blink.webp",
  cheer: "/mascot/cheer.webp",
  run: "/mascot/run.webp",
  jump: "/mascot/jump.webp",
  fist: "/mascot/fist.webp",
  thumbs: "/mascot/thumbs.webp",
};

const BURST_PARTICLES = [
  { bx: "-46px", by: "-42px", color: "text-amber-500", delay: "0ms" },
  { bx: "48px", by: "-38px", color: "text-brand-bright", delay: "30ms" },
  { bx: "-56px", by: "4px", color: "text-yellow-400", delay: "60ms" },
  { bx: "56px", by: "6px", color: "text-orange-500", delay: "40ms" },
  { bx: "-22px", by: "-58px", color: "text-brand", delay: "20ms" },
  { bx: "24px", by: "-56px", color: "text-amber-400", delay: "50ms" },
];

type HeroMood = "talk" | "run" | "cheer";

const MOOD_LINES: Record<HeroMood, string[]> = {
  talk: [
    "Halo akang teteh! Aku maskot Sorazie, siap nemenin kamu daftar!",
    "Sudah punya nomor dada Fun Run? Cek & konfirmasi 5 km di menu Cek Status ya!",
    "Pendaftaran Fun Run ditutup Senin, 7 Desember pukul 15.00 WIB!",
    "Jangan lupa hadir tepat pukul 06.00 pagi untuk briefing & pemanasan!",
  ],
  run: [
    "Ayo lari bareng di Fun Run 5 km! Tanpa batas kuota peserta lho!",
    "Kumpulkan 9 cap berbeda di tiap pos biar berhak ikut undian doorprize!",
    "Dress code Fun Run baju putih ya, semangat pace 9 per kilometer!",
  ],
  cheer: [
    "Yeay! Semangat Class Meeting Sorazie SMK Negeri 1 Cianjur!",
    "Daftarkan tim angkatan jurusanmu dan pantau bagan realtime di sini!",
    "Keren banget! Ketuk aku lagi kalau butuh semangat tambahan!",
  ],
};

/**
 * Hook typewriter + lip-sync talking state (seperti maskot Duolingo saat berbicara).
 */
function useTypewriterSpeech(fullText: string, speechId: number) {
  const [typedCount, setTypedCount] = useState(0);
  const [mouthOpen, setMouthOpen] = useState(true);

  const isTalking = typedCount < fullText.length;

  useEffect(() => {
    let idx = 0;
    const typeTimer = window.setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        setTypedCount(fullText.length);
        window.clearInterval(typeTimer);
      } else {
        setTypedCount(idx);
      }
    }, 36);

    const lipTimer = window.setInterval(() => {
      setMouthOpen((v) => !v);
    }, 135);

    return () => {
      window.clearInterval(typeTimer);
      window.clearInterval(lipTimer);
    };
  }, [fullText, speechId]);

  return {
    displayedText: fullText.slice(0, typedCount),
    isTalking,
    mouthOpen,
  };
}

/**
 * Hook kedip mata alami setiap ~3.4 detik saat maskot idle.
 */
function useNaturalBlink(enabled: boolean) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let blinkTimeout: number | undefined;

    const interval = window.setInterval(() => {
      setBlinking(true);
      blinkTimeout = window.setTimeout(() => {
        setBlinking(false);
      }, 170);
    }, 3400);

    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [enabled]);

  return enabled && blinking;
}

/**
 * Maskot interaktif utama di Hero Beranda:
 * - Animasi idle (bernapas + kedip mata alami)
 * - Animasi bicara lip-sync (mulut buka-tutup sinkron dengan teks berjalan)
 * - Animasi lari, sorak, & lompat gembira dengan ledakan bintang saat diketuk
 * - 100% menggunakan sprite asli Sorazie (sama persis dengan gambar)
 */
export function SorazieMascotHero() {
  const [mood, setMood] = useState<HeroMood>("talk");
  const [lineIdx, setLineIdx] = useState(0);
  const [speechId, setSpeechId] = useState(0);
  const [jumping, setJumping] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const lines = MOOD_LINES[mood];
  const fullText = lines[lineIdx % lines.length];
  const { displayedText, isTalking, mouthOpen } = useTypewriterSpeech(
    fullText,
    speechId
  );

  // Kedip mata aktif ketika sedang idle di mode sapa/bicara
  const isBlinking = useNaturalBlink(
    mood === "talk" && !isTalking && !jumping
  );

  // Tentukan frame gambar aktif secara instan tanpa kedip jaringan
  let activeFrame: FrameKey = "wave-closed";
  let animClass = "animate-mascot-idle";

  if (jumping) {
    activeFrame = "jump";
    animClass = "animate-mascot-jump";
  } else if (mood === "run") {
    activeFrame = "run";
    animClass = "animate-mascot-run";
  } else if (mood === "cheer") {
    activeFrame = isTalking && mouthOpen ? "cheer" : "thumbs";
    animClass = isTalking ? "animate-mascot-talk" : "animate-mascot-cheer";
  } else {
    // Mode talk / idle (gaya Duolingo: mulut gerak saat bicara, mata berkedip saat diam)
    if (isTalking) {
      activeFrame = mouthOpen ? "wave" : "wave-closed";
      animClass = "animate-mascot-talk";
    } else if (isBlinking) {
      activeFrame = "wave-blink";
      animClass = "animate-mascot-idle";
    } else {
      activeFrame = "wave-closed";
      animClass = "animate-mascot-idle";
    }
  }

  function triggerJumpAndSpeak(nextMood?: HeroMood) {
    const targetMood = nextMood ?? mood;
    setMood(targetMood);
    setLineIdx((prev) => prev + 1);
    setSpeechId((id) => id + 1);
    setJumping(true);
    setBurstKey((k) => k + 1);
    window.setTimeout(() => setJumping(false), 720);
  }

  const preloadFrames: FrameKey[] = [
    "wave",
    "wave-closed",
    "wave-blink",
    "run",
    "cheer",
    "thumbs",
    "jump",
  ];

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Balon bicara dengan efek ketik (sinkron lip-sync) */}
      <div
        role="status"
        aria-live="polite"
        className="relative mb-2.5 min-h-[54px] w-full max-w-[265px] rounded-2xl border border-orange-200 bg-white px-3.5 py-2.5 text-center text-xs font-bold leading-snug text-navy shadow-sm"
      >
        <span>{displayedText}</span>
        {isTalking && (
          <span
            aria-hidden="true"
            className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-brand align-middle"
          />
        )}
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-orange-200 bg-white"
        />
      </div>

      {/* Area Karakter Maskot */}
      <button
        type="button"
        onClick={() => triggerJumpAndSpeak()}
        aria-label="Ketuk maskot Sorazie untuk berinteraksi"
        className="group relative flex flex-col items-center rounded-3xl p-2 focus-visible:outline-2 focus-visible:outline-brand-bright"
      >
        {/* Partikel bintang meledak saat diketuk */}
        {burstKey > 0 && (
          <div
            key={burstKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            {BURST_PARTICLES.map((p, i) => (
              <svg
                key={i}
                viewBox="0 0 24 24"
                fill="currentColor"
                style={
                  {
                    "--bx": p.bx,
                    "--by": p.by,
                    animationDelay: p.delay,
                  } as React.CSSProperties
                }
                className={`animate-mascot-burst absolute h-4 w-4 ${p.color}`}
              >
                <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
              </svg>
            ))}
          </div>
        )}

        {/* Garis angin saat mode lari */}
        {mood === "run" && !jumping && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-3 top-1/2 flex -translate-y-1/2 flex-col gap-2"
          >
            <span className="animate-mascot-speedline h-0.5 w-6 rounded-full bg-brand-bright/70" />
            <span
              style={{ animationDelay: "0.18s" }}
              className="animate-mascot-speedline h-0.5 w-8 rounded-full bg-amber-500/70"
            />
            <span
              style={{ animationDelay: "0.35s" }}
              className="animate-mascot-speedline h-0.5 w-5 rounded-full bg-brand/60"
            />
          </div>
        )}

        {/* Stack frame preloaded agar kedip mata & gerak mulut 0ms tanpa flicker */}
        <div
          className={`relative h-40 w-40 transition-transform duration-150 group-hover:scale-105 group-active:scale-95 sm:h-48 sm:w-48 ${animClass}`}
        >
          {preloadFrames.map((fk) => (
            <Image
              key={fk}
              src={FRAME_SRC[fk]}
              alt={fk === activeFrame ? "Maskot Sorazie SMKN 1 Cianjur" : ""}
              aria-hidden={fk !== activeFrame}
              width={220}
              height={220}
              priority={fk === "wave" || fk === "wave-closed"}
              className={`absolute inset-0 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(22,35,59,0.16)] ${
                fk === activeFrame ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            />
          ))}
        </div>

        {/* Bayangan tanah dinamis */}
        <div
          aria-hidden="true"
          className="animate-mascot-shadow -mt-2 h-3 w-24 rounded-full bg-navy/25 blur-[2px]"
        />
      </button>

      {/* Tombol reaksi interaktif (gaya karakter hidup) */}
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {(
          [
            { id: "talk", label: "Sapa" },
            { id: "run", label: "Lari 5 km" },
            { id: "cheer", label: "Semangat!" },
          ] as const
        ).map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => triggerJumpAndSpeak(btn.id)}
            className={`min-h-8 rounded-full px-3 text-[11px] font-bold transition-colors ${
              mood === btn.id
                ? "bg-navy text-white shadow-2xs"
                : "border border-orange-200 bg-white/90 text-navy hover:border-brand hover:text-brand"
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Maskot kontekstual untuk halaman Fun Run & kartu bukti pendaftaran.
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
  const currentPose: FrameKey = jumping ? "jump" : pose;
  const anim =
    jumping
      ? "animate-mascot-jump"
      : pose === "run"
        ? "animate-mascot-run"
        : pose === "cheer" || pose === "fist"
          ? "animate-mascot-cheer"
          : "animate-mascot-idle";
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
        className={`relative ${dim} ${anim} transition-transform group-active:scale-95`}
      >
        <Image
          src={FRAME_SRC[currentPose]}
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
      "Isi data dengan jujur & siap hadir pukul 06.00 pagi ya!",
      "Pendaftaran Fun Run ditutup Senin, 7 Des pukul 15.00 WIB.",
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
 * Maskot pendamping mini di pojok kanan bawah sub-halaman publik (dengan lip-sync & kedip mata).
 */
export function SorazieMascotBuddy() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [speechId, setSpeechId] = useState(0);
  const [jumping, setJumping] = useState(false);

  const isVisible =
    !pathname.startsWith("/ziebazoka") && pathname !== "/" && !hidden;

  const ctx = CONTEXT_TIPS.find((c) => pathname.startsWith(c.match)) ?? {
    pose: "wave" as MascotPose,
    tips: [
      "Butuh bantuan? Tekan ikon tanda tanya (?) di kanan atas!",
      "Semangat mengikuti Sorazie Class Meeting!",
    ],
  };

  const fullTip = ctx.tips[tipIndex % ctx.tips.length];
  const { displayedText, isTalking, mouthOpen } = useTypewriterSpeech(
    bubbleOpen ? fullTip : "",
    speechId
  );
  const isBlinking = useNaturalBlink(isVisible && !bubbleOpen && !jumping);

  if (!isVisible) return null;

  let activeFrame: FrameKey = "wave-closed";
  let animClass = "animate-mascot-idle";

  if (jumping) {
    activeFrame = "jump";
    animClass = "animate-mascot-jump";
  } else if (bubbleOpen && isTalking) {
    activeFrame = mouthOpen ? "wave" : "wave-closed";
    animClass = "animate-mascot-talk";
  } else if (isBlinking) {
    activeFrame = "wave-blink";
    animClass = "animate-mascot-idle";
  } else {
    activeFrame = ctx.pose === "wave" ? "wave-closed" : ctx.pose;
    animClass =
      ctx.pose === "run" ? "animate-mascot-run" : "animate-mascot-idle";
  }

  function handleTapBuddy() {
    setJumping(true);
    setBubbleOpen(true);
    setTipIndex((i) => i + 1);
    setSpeechId((s) => s + 1);
    window.setTimeout(() => setJumping(false), 680);
  }

  return (
    <div className="fixed bottom-3 right-3 z-30 flex flex-col items-end sm:bottom-5 sm:right-5">
      {bubbleOpen && (
        <div className="mb-2 flex max-w-[230px] items-start gap-2 rounded-2xl border border-orange-200 bg-white p-3 text-xs font-bold leading-snug text-navy shadow-lg">
          <span>
            {displayedText}
            {isTalking && (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-brand align-middle"
              />
            )}
          </span>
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
          <div className={`relative h-14 w-14 sm:h-16 sm:w-16 ${animClass}`}>
            <Image
              src={FRAME_SRC[activeFrame]}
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
