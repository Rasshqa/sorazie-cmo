"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type MascotPose = "wave" | "cheer" | "run" | "jump" | "fist" | "thumbs";
type HeroMood = "talk" | "run" | "cheer";

const BURST_PARTICLES = [
  { bx: "-52px", by: "-46px", color: "text-amber-500", delay: "0ms" },
  { bx: "54px", by: "-42px", color: "text-brand-bright", delay: "30ms" },
  { bx: "-62px", by: "4px", color: "text-yellow-400", delay: "60ms" },
  { bx: "62px", by: "6px", color: "text-orange-500", delay: "40ms" },
  { bx: "-24px", by: "-64px", color: "text-brand", delay: "20ms" },
  { bx: "26px", by: "-62px", color: "text-amber-400", delay: "50ms" },
];

const MOOD_LINES: Record<HeroMood, string[]> = {
  talk: [
    "Halo akang teteh! Aku Sorazie, siap nemenin kamu daftar Class Meeting!",
    "Sudah punya nomor dada Fun Run? Lengkapi konfirmasi 5 km di menu Cek Status ya!",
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
    "Keren banget! Ketuk aku lagi kalau butuh tips & semangat!",
  ],
};

/**
 * Typewriter + lip-sync talking state (mulut bergerak sinkron saat bicara).
 */
function useTypewriterSpeech(fullText: string, speechId: number) {
  const [typedCount, setTypedCount] = useState(0);
  const [mouthFrame, setMouthFrame] = useState<0 | 1 | 2>(1);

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
    }, 34);

    const lipTimer = window.setInterval(() => {
      setMouthFrame((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 115);

    return () => {
      window.clearInterval(typeTimer);
      window.clearInterval(lipTimer);
    };
  }, [fullText, speechId]);

  return {
    displayedText: fullText.slice(0, typedCount),
    isTalking,
    mouthFrame,
  };
}

/**
 * Kedip mata alami setiap ~3.2 detik.
 */
function useNaturalBlink(enabled: boolean) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let blinkTimeout: number | undefined;

    const interval = window.setInterval(() => {
      setBlinking(true);
      blinkTimeout = window.setTimeout(() => setBlinking(false), 160);
    }, 3200);

    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [enabled]);

  return enabled && blinking;
}

/**
 * Eye-tracking kursor (seperti maskot Hakki / Duolingo) + lirik alami saat idle di HP.
 */
function useEyeTracking(ref: React.RefObject<SVGSVGElement | null>) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const lastPointerAt = useRef(0);

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      const el = ref.current;
      if (!el) return;
      lastPointerAt.current = Date.now();
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.44;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxPull = Math.min(1, dist / 220);
      setOffset({
        x: (dx / dist) * 4.2 * maxPull,
        y: (dy / dist) * 3.4 * maxPull,
      });
    }

    // Lirik mata alami saat idle (khusus pengguna HP tanpa mouse)
    const idleLook = window.setInterval(() => {
      if (Date.now() - lastPointerAt.current < 3000) return;
      const spots = [
        { x: 0, y: 0 },
        { x: 2.6, y: -1.0 },
        { x: -2.4, y: 0.6 },
        { x: 0.5, y: 1.4 },
        { x: 0, y: 0 },
      ];
      const pick = spots[Math.floor(Math.random() * spots.length)];
      setOffset(pick);
    }, 2600);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.clearInterval(idleLook);
    };
  }, [ref]);

  return offset;
}

/**
 * Karakter SVG Rigged Maskot Sorazie (100% sama persis dengan desain resmi Sorazie):
 * - Kepala bintang kuning-oranye lembut, ikat kepala oranye bertali kanan,
 * - Mata biru tua berbintang emas + 2 kilau putih yang mengikuti kursor & berkedip,
 * - Pipi merah muda, mulut lip-sync saat bicara,
 * - Syal oranye bertuliskan "SORAZIE" putih miring + ujung syal berkibar,
 * - Tangan kanan melambai hidup & tangan kiri memegang potongan puzzle oranye.
 */
function SorazieCharacterSvg({
  mood = "talk",
  isTalking = false,
  mouthFrame = 0,
  isBlinking = false,
  jumping = false,
  className = "h-full w-full",
}: {
  mood?: HeroMood;
  isTalking?: boolean;
  mouthFrame?: 0 | 1 | 2;
  isBlinking?: boolean;
  jumping?: boolean;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const eye = useEyeTracking(svgRef);

  const happyEyes = jumping;
  const openMouth = jumping || (isTalking && mouthFrame !== 0);
  const wideMouth = jumping || (isTalking && mouthFrame === 2);

  // Gerak lengan & tubuh per mode
  const bodyAnim = jumping
    ? "animate-mascot-jump"
    : mood === "run"
      ? "animate-mascot-run"
      : isTalking
        ? "animate-mascot-talk"
        : mood === "cheer"
          ? "animate-mascot-cheer"
          : "animate-mascot-idle";

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 220 220"
      className={`${className} overflow-visible`}
      role="img"
      aria-label="Maskot Sorazie SMKN 1 Cianjur"
    >
      <defs>
        {/* Gradien kulit bintang kuning-oranye hangat khas ilustrasi Sorazie */}
        <radialGradient id="sorazieStarSkin" cx="46%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="55%" stopColor="#FFD24C" />
          <stop offset="86%" stopColor="#F6A22E" />
          <stop offset="100%" stopColor="#E67A1E" />
        </radialGradient>

        <linearGradient id="sorazieBodyGrad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#FFD658" />
          <stop offset="72%" stopColor="#F9AE35" />
          <stop offset="100%" stopColor="#E57E1E" />
        </linearGradient>

        <linearGradient id="sorazieOrangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5841F" />
          <stop offset="55%" stopColor="#E56114" />
          <stop offset="100%" stopColor="#C4460D" />
        </linearGradient>

        <linearGradient id="soraziePuzzleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F78B1F" />
          <stop offset="60%" stopColor="#DF6212" />
          <stop offset="100%" stopColor="#B8430A" />
        </linearGradient>

        <linearGradient id="sorazieEyeIris" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#1B2E59" />
          <stop offset="100%" stopColor="#0E1A36" />
        </linearGradient>
      </defs>

      <g className={bodyAnim}>
        {/* Ujung syal belakang berkibar */}
        <path
          d="M148 134 C162 132 174 139 180 147 C171 151 162 151 153 147 Z"
          fill="url(#sorazieOrangeGrad)"
          stroke="#B5400B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Tangan Kanan (sisi kiri viewer) - melambai / sorak */}
        <g
          style={{
            transformOrigin: "78px 142px",
            transform: jumping
              ? "rotate(38deg) translateY(-6px)"
              : mood === "cheer"
                ? "rotate(42deg) translateY(-4px)"
                : mood === "run"
                  ? "rotate(-16deg)"
                  : isTalking
                    ? "rotate(12deg)"
                    : "rotate(0deg)",
            transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Lengan */}
          <path
            d="M84 140 C66 138 54 132 45 123 C40 118 35 123 39 129 C48 142 62 150 82 152 Z"
            fill="url(#sorazieBodyGrad)"
            stroke="#DC7A1D"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Telapak tangan + 4 jari melambai khas Sorazie */}
          <g transform="translate(22, 102)">
            <path
              d="M28 24 C29 14 35 9 38 11 C41 13 39 22 36 27 C41 25 46 29 44 33 C42 36 35 37 30 37 C22 38 14 35 10 31 C7 28 9 23 14 24 C10 21 8 16 12 14 C15 12 20 16 23 19 C20 14 20 8 24 8 C27 8 28 15 28 24 Z"
              fill="url(#sorazieStarSkin)"
              stroke="#DC7A1D"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Tubuh & Dua Kaki Bulat */}
        <path
          d="M84 134 L148 134 L146 168 C146 177 149 187 148 194 C147 201 139 204 130 203 C122 202 120 195 120 185 L120 176 L112 176 L112 185 C112 195 110 202 102 203 C93 204 85 201 84 194 C83 187 86 177 86 168 Z"
          fill="url(#sorazieBodyGrad)"
          stroke="#DC7A1D"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Tangan Kiri (sisi kanan viewer) memegang potongan puzzle oranye */}
        <g
          style={{
            transformOrigin: "148px 144px",
            transform: jumping
              ? "rotate(-18deg) translateY(-5px)"
              : mood === "run"
                ? "rotate(18deg)"
                : isTalking
                  ? "rotate(-6deg)"
                  : "rotate(0deg)",
            transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Lengan */}
          <path
            d="M144 138 C156 141 164 149 166 158 C167 163 158 165 154 160 C150 155 146 151 142 150 Z"
            fill="url(#sorazieBodyGrad)"
            stroke="#DC7A1D"
            strokeWidth="1.5"
          />
          {/* Potongan Puzzle Oranye khas Sorazie */}
          <g transform="translate(148, 134) rotate(-14)">
            <path
              d="M6 12 L15 12 C15 7 22 7 22 12 L31 12 L31 20 C36 20 36 27 31 27 L31 36 L22 36 C22 31 15 31 15 36 L6 36 L6 27 C1 27 1 20 6 20 Z"
              fill="url(#soraziePuzzleGrad)"
              stroke="#A93C08"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Highlight tipis di puzzle */}
            <path
              d="M9 15 L26 15"
              stroke="#FFB26B"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
          {/* Jari-jari kuning memeluk bagian bawah puzzle */}
          <path
            d="M159 162 C163 157 171 157 175 162 C178 166 175 174 169 175 C163 176 156 171 159 162 Z"
            fill="url(#sorazieStarSkin)"
            stroke="#DC7A1D"
            strokeWidth="1.5"
          />
          <path
            d="M164 162 L164 170 M169 161 L169 170"
            stroke="#DC7A1D"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </g>

        {/* Kepala Bintang 5 Sudut Membulat (identik proporsi Sorazie) */}
        <path
          d="M116 26
             C122 26 129 44 136 58
             C152 62 174 68 176 76
             C178 84 164 102 156 114
             C158 124 156 132 148 135
             C136 139 126 139 116 139
             C106 139 96 139 84 135
             C76 132 74 124 76 114
             C68 102 54 84 56 76
             C58 68 80 62 96 58
             C103 44 110 26 116 26 Z"
          fill="url(#sorazieStarSkin)"
          stroke="#DF7B1C"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Ikat Kepala Oranye di Puncak Bintang + Simpul Ekor Kanan */}
        <g>
          <path
            d="M95 51 C108 54 124 53 137 47 C139 51 139 54 137 57 C124 61 108 62 94 59 C93 56 93 53 95 51 Z"
            fill="url(#sorazieOrangeGrad)"
            stroke="#B5400B"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Ekor ikatan pita oranye ke kanan atas */}
          <path
            d="M135 50 C143 47 148 40 150 34 C154 36 154 44 150 50 C152 53 149 57 143 57 C139 57 136 55 135 50 Z"
            fill="url(#sorazieOrangeGrad)"
            stroke="#B5400B"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>

        {/* Alis Hangat (ikut terangkat saat bicara/lompat) */}
        <g
          style={{
            transform: jumping
              ? "translateY(-3px)"
              : isTalking
                ? "translateY(-1.5px)"
                : "translateY(0px)",
            transition: "transform 160ms ease-out",
          }}
        >
          <path
            d="M90 67 C96 63 104 63 109 66"
            fill="none"
            stroke="#D16714"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M123 66 C128 63 136 63 142 67"
            fill="none"
            stroke="#D16714"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>

        {/* Sepasang Mata Berbintang Sorazie (Follow Cursor + Natural Blink!) */}
        {happyEyes || isBlinking ? (
          <g>
            {/* Mata tertutup melengkung gembira / berkedip */}
            <path
              d="M89 92 C93 80 107 80 111 92"
              fill="none"
              stroke="#172544"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M121 92 C125 80 139 80 143 92"
              fill="none"
              stroke="#172544"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g>
            {/* Mata Kiri */}
            <ellipse
              cx="99"
              cy="90"
              rx="15.5"
              ry="16.5"
              fill="#FFFDF5"
              stroke="#D07D38"
              strokeWidth="2"
            />
            <g
              style={{
                transform: `translate(${eye.x}px, ${eye.y}px)`,
                transition: "transform 80ms ease-out",
              }}
            >
              <ellipse
                cx="100.5"
                cy="90"
                rx="12.5"
                ry="14"
                fill="url(#sorazieEyeIris)"
              />
              {/* Bintang emas 4 sudut di dalam iris */}
              <path
                d="M101 82 L103 88 L108.5 90 L103 92 L101 98 L99 92 L93.5 90 L99 88 Z"
                fill="#FDE68A"
              />
              {/* 2 kilau putih kecil khas Sorazie */}
              <circle cx="94.5" cy="84" r="2.2" fill="#FFFFFF" />
              <circle cx="105.5" cy="84.5" r="1.4" fill="#FFFFFF" />
            </g>

            {/* Mata Kanan */}
            <ellipse
              cx="133"
              cy="90"
              rx="15.5"
              ry="16.5"
              fill="#FFFDF5"
              stroke="#D07D38"
              strokeWidth="2"
            />
            <g
              style={{
                transform: `translate(${eye.x}px, ${eye.y}px)`,
                transition: "transform 80ms ease-out",
              }}
            >
              <ellipse
                cx="131.5"
                cy="90"
                rx="12.5"
                ry="14"
                fill="url(#sorazieEyeIris)"
              />
              <path
                d="M132 82 L134 88 L139.5 90 L134 92 L132 98 L130 92 L124.5 90 L130 88 Z"
                fill="#FDE68A"
              />
              <circle cx="125.5" cy="84" r="2.2" fill="#FFFFFF" />
              <circle cx="136.5" cy="84.5" r="1.4" fill="#FFFFFF" />
            </g>
          </g>
        )}

        {/* Pipi Merah Muda Lembut */}
        <ellipse
          cx="82"
          cy="109"
          rx="7.5"
          ry="4.2"
          fill="#DF7B5B"
          opacity="0.72"
        />
        <ellipse
          cx="150"
          cy="109"
          rx="7.5"
          ry="4.2"
          fill="#DF7B5B"
          opacity="0.72"
        />

        {/* Mulut Dinamis (Lip-sync saat bicara, senyum hangat saat diam, O saat lompat) */}
        {openMouth ? (
          <g>
            <path
              d={
                wideMouth
                  ? "M102 110 C108 110 124 110 130 110 C130 124 123 128 116 128 C109 128 102 124 102 110 Z"
                  : "M104 112 C110 112 122 112 128 112 C127 121 122 124 116 124 C110 124 105 121 104 112 Z"
              }
              fill="#5B2818"
            />
            <ellipse
              cx="116"
              cy={wideMouth ? 123 : 121}
              rx={wideMouth ? 8 : 6.5}
              ry={wideMouth ? 4.2 : 3}
              fill="#D9746D"
            />
          </g>
        ) : (
          <path
            d="M104 114 C109 122 123 122 128 114"
            fill="none"
            stroke="#5B2818"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}

        {/* Syal Oranye bertuliskan "SORAZIE" */}
        <path
          d="M80 132 C98 138 134 138 152 132 C154 139 151 147 145 151 C130 155 102 155 87 151 C81 147 78 139 80 132 Z"
          fill="url(#sorazieOrangeGrad)"
          stroke="#B5400B"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <text
          x="116"
          y="147"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="12.5"
          fontWeight="800"
          fontStyle="italic"
          letterSpacing="0.8"
          style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}
        >
          SORAZIE
        </text>
      </g>
    </svg>
  );
}

/**
 * Maskot interaktif utama di Hero Beranda (gaya Hakki / Duolingo dengan bingkai bulat + eye tracking + lip-sync).
 */
export function SorazieMascotHero() {
  const [mood, setMood] = useState<HeroMood>("talk");
  const [lineIdx, setLineIdx] = useState(0);
  const [speechId, setSpeechId] = useState(0);
  const [jumping, setJumping] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const lines = MOOD_LINES[mood];
  const fullText = lines[lineIdx % lines.length];
  const { displayedText, isTalking, mouthFrame } = useTypewriterSpeech(
    fullText,
    speechId
  );
  const isBlinking = useNaturalBlink(!jumping);

  function triggerInteract(nextMood?: HeroMood) {
    const targetMood = nextMood ?? mood;
    setMood(targetMood);
    setLineIdx((prev) => prev + 1);
    setSpeechId((id) => id + 1);
    setJumping(true);
    setBurstKey((k) => k + 1);
    window.setTimeout(() => setJumping(false), 680);
  }

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Balon bicara ketik hidup */}
      <div
        role="status"
        aria-live="polite"
        className="relative mb-3 min-h-[54px] w-full max-w-[268px] rounded-2xl border border-orange-200 bg-white px-3.5 py-2.5 text-center text-xs font-bold leading-snug text-navy shadow-sm"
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

      {/* Bingkai Bulat Maskot Interaktif (gaya Hakki + warna khas Sorazie) */}
      <button
        type="button"
        onClick={() => triggerInteract()}
        aria-label="Ketuk maskot Sorazie untuk tips"
        className="group relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-brand-bright"
      >
        {/* Partikel bintang meledak saat diketuk */}
        {burstKey > 0 && (
          <div
            key={burstKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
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

        {/* Lingkaran bingkai dengan aksen oranye di belakang */}
        <div className="relative h-44 w-44 sm:h-52 sm:w-52">
          {/* Ring offset oranye */}
          <div
            aria-hidden="true"
            className="absolute inset-1 translate-x-1.5 translate-y-1 rounded-full bg-brand-bright/85"
          />
          {/* Lingkaran utama putih dengan border navy tegas */}
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] border-navy bg-white p-1.5 shadow-md transition-transform duration-150 group-hover:scale-[1.03] group-active:scale-95">
            <SorazieCharacterSvg
              mood={mood}
              isTalking={isTalking}
              mouthFrame={mouthFrame}
              isBlinking={isBlinking}
              jumping={jumping}
              className="h-[96%] w-[96%]"
            />
          </div>
        </div>

        {/* Badge pil navy khas (seperti HAKKI · AI PARALEGAL) */}
        <span className="relative z-10 -mt-3 inline-flex items-center gap-1.5 rounded-xl border-2 border-navy bg-navy px-4 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm">
          <span className="h-2 w-2 rounded-full bg-orange-400" />
          <span>SORAZIE · MASKOT</span>
        </span>
        <span className="mt-1.5 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
          Klik Maskot Untuk Tips
        </span>
      </button>

      {/* Tombol reaksi cepat */}
      <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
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
            onClick={() => triggerInteract(btn.id)}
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
  const isBlinking = useNaturalBlink(!jumping);
  const mood: HeroMood =
    pose === "run" ? "run" : pose === "cheer" || pose === "fist" ? "cheer" : "talk";
  const dim = size === "sm" ? "h-16 w-16" : "h-24 w-24 sm:h-28 sm:w-28";

  return (
    <button
      type="button"
      onClick={() => {
        setJumping(true);
        window.setTimeout(() => setJumping(false), 680);
      }}
      aria-label="Maskot Sorazie"
      className="group inline-flex flex-col items-center select-none"
    >
      <div
        className={`${dim} flex items-center justify-center rounded-full border-2 border-navy bg-white p-1 shadow-xs transition-transform group-active:scale-95`}
      >
        <SorazieCharacterSvg
          mood={mood}
          isBlinking={isBlinking}
          jumping={jumping}
          className="h-full w-full"
        />
      </div>
      {caption && (
        <span className="mt-1 text-[11px] font-bold text-navy">{caption}</span>
      )}
    </button>
  );
}

const CONTEXT_TIPS: { match: string; mood: HeroMood; tips: string[] }[] = [
  {
    match: "/daftar/fun-run",
    mood: "run",
    tips: [
      "Isi data dengan jujur & siap hadir pukul 06.00 pagi ya!",
      "Pendaftaran Fun Run ditutup Senin, 7 Des pukul 15.00 WIB.",
      "Setelah daftar, langsung gabung grup WA Fun Run ya!",
    ],
  },
  {
    match: "/cek",
    mood: "talk",
    tips: [
      "Sudah punya nomor dada? Klik Lengkapi Konfirmasi 5 km!",
      "Nomor dada dan pembayaran lunas kamu tetap aman.",
      "Bisa cari pakai nama lengkap atau kode 8 digit.",
    ],
  },
  {
    match: "/bagan",
    mood: "cheer",
    tips: [
      "Bagan pertandingan update otomatis secara realtime!",
      "Ayo dukung tim jurusan kamu sampai final!",
    ],
  },
  {
    match: "/daftar/",
    mood: "cheer",
    tips: [
      "Tim berlaku per angkatan per jurusan (bukan per kelas).",
      "Setelah daftar, bagikan link grup WA ke rekan tim!",
    ],
  },
];

/**
 * Maskot pendamping mini di pojok kanan bawah sub-halaman publik (dengan eye-tracking, kedip & lip-sync).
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
    mood: "talk" as HeroMood,
    tips: [
      "Butuh bantuan? Tekan ikon tanda tanya (?) di kanan atas!",
      "Semangat mengikuti Sorazie Class Meeting!",
    ],
  };

  const fullTip = ctx.tips[tipIndex % ctx.tips.length];
  const { displayedText, isTalking, mouthFrame } = useTypewriterSpeech(
    bubbleOpen ? fullTip : "",
    speechId
  );
  const isBlinking = useNaturalBlink(isVisible && !jumping);

  if (!isVisible) return null;

  function handleTapBuddy() {
    setJumping(true);
    setBubbleOpen(true);
    setTipIndex((i) => i + 1);
    setSpeechId((s) => s + 1);
    window.setTimeout(() => setJumping(false), 660);
  }

  return (
    <div className="fixed bottom-3 right-3 z-30 flex flex-col items-end sm:bottom-5 sm:right-5">
      {bubbleOpen && (
        <div className="mb-2 flex max-w-[235px] items-start gap-2 rounded-2xl border border-orange-200 bg-white p-3 text-xs font-bold leading-snug text-navy shadow-lg">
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
          className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-navy bg-white p-1 shadow-md transition-transform hover:scale-105 active:scale-95 sm:h-18 sm:w-18"
        >
          <SorazieCharacterSvg
            mood={ctx.mood}
            isTalking={bubbleOpen && isTalking}
            mouthFrame={mouthFrame}
            isBlinking={isBlinking}
            jumping={jumping}
            className="h-full w-full"
          />
        </button>
      </div>
    </div>
  );
}
