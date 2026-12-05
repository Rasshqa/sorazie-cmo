import crypto from "node:crypto";
import { headers } from "next/headers";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------------
// 1. Client IP helper
// ---------------------------------------------------------------------------
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const xff = h.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return h.get("x-real-ip")?.trim() || "unknown";
}

function makeRateLimitKey(scope: string, identifier: string): string {
  if (identifier === "global") return `${scope}:global`;
  const digest = crypto
    .createHash("sha256")
    .update(identifier)
    .digest("hex")
    .slice(0, 24);
  return `${scope}:${digest}`;
}

// ---------------------------------------------------------------------------
// 2. Distributed atomic rate limiter (Supabase Postgres + in-memory fallback)
// ---------------------------------------------------------------------------
interface BucketEntry {
  hits: number[];
}

const buckets = new Map<string, BucketEntry>();
const MAX_BUCKETS = 5000;

function checkInMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, v] of buckets) {
      if (v.hits.length === 0 || now - v.hits[v.hits.length - 1] > windowMs) {
        buckets.delete(k);
      }
    }
  }

  const entry = buckets.get(key) ?? { hits: [] };
  const recent = entry.hits.filter((t) => now - t < windowMs);

  if (recent.length >= maxRequests) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, { hits: recent });
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  buckets.set(key, { hits: recent });
  return { allowed: true, retryAfterSec: 0 };
}

export async function consumeRateLimit(
  scope: string,
  identifier: string,
  maxRequests: number,
  windowSec: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const key = makeRateLimitKey(scope, identifier);
  const admin = createAdminSupabaseClient();

  if (admin) {
    const { data, error } = await admin.rpc("consume_rate_limit", {
      p_key: key,
      p_max: maxRequests,
      p_window_sec: windowSec,
    });
    if (!error && data) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row && typeof row.allowed === "boolean") {
        return {
          allowed: row.allowed,
          retryAfterSec: Number(row.retry_after_sec ?? 0),
        };
      }
    }
  }

  // Fallback in-memory jika migrasi 0005 belum dijalankan atau DB lokal belum terhubung
  return checkInMemoryRateLimit(key, maxRequests, windowSec * 1000);
}

export async function resetRateLimit(
  scope: string,
  identifier: string
): Promise<void> {
  const key = makeRateLimitKey(scope, identifier);
  buckets.delete(key);

  const admin = createAdminSupabaseClient();
  if (admin) {
    await admin.rpc("reset_rate_limit", { p_key: key });
  }
}

// ---------------------------------------------------------------------------
// 3. Anti-bot signed form token (HMAC-SHA256 timestamp)
// ---------------------------------------------------------------------------
function getFormSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "sorazie-local-form-secret"
  );
}

export function createFormToken(): string {
  const ts = String(Date.now());
  const sig = crypto
    .createHmac("sha256", getFormSecret())
    .update(`form:${ts}`)
    .digest("hex")
    .slice(0, 24);
  return `${ts}.${sig}`;
}

export function verifyFormSubmissionGuard(formData: FormData): {
  ok: boolean;
  error?: string;
} {
  // Honeypot: harus selalu kosong untuk manusia
  const honeypot = String(formData.get("website") ?? "").trim();
  if (honeypot.length > 0) {
    return {
      ok: false,
      error: "Permintaan ditolak oleh sistem anti-bot.",
    };
  }

  const token = String(formData.get("_ft") ?? "").trim();
  const dot = token.indexOf(".");
  if (dot <= 0) {
    return {
      ok: false,
      error: "Sesi formulir tidak valid. Muat ulang halaman lalu coba lagi.",
    };
  }

  const tsStr = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const ts = Number(tsStr);
  if (!Number.isFinite(ts)) {
    return {
      ok: false,
      error: "Sesi formulir tidak valid. Muat ulang halaman lalu coba lagi.",
    };
  }

  const expectedSig = crypto
    .createHmac("sha256", getFormSecret())
    .update(`form:${tsStr}`)
    .digest("hex")
    .slice(0, 24);

  const sigBuf = crypto.createHash("sha256").update(sig).digest();
  const expBuf = crypto.createHash("sha256").update(expectedSig).digest();
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) {
    return {
      ok: false,
      error: "Token formulir tidak valid. Muat ulang halaman lalu coba lagi.",
    };
  }

  const elapsedMs = Date.now() - ts;
  // Manusia butuh minimal ~2 detik untuk mengisi formulir
  if (elapsedMs < 2000) {
    return {
      ok: false,
      error: "Pengiriman terlalu cepat. Mohon periksa data lalu kirim ulang.",
    };
  }
  // Token kadaluarsa setelah 4 jam
  if (elapsedMs > 4 * 60 * 60 * 1000) {
    return {
      ok: false,
      error: "Halaman formulir sudah terlalu lama terbuka. Muat ulang halaman lalu kirim lagi.",
    };
  }

  return { ok: true };
}

// ---------------------------------------------------------------------------
// 4. Strict person name validation (blocks gibberish / pasted spam / symbols)
// ---------------------------------------------------------------------------
const SPAM_NAME_REGEX =
  /^(test|tes|coba|asdf|qwer|zxcv|bot|spam|admin|hack|script|select |drop |union )/i;

export function validatePersonName(rawName: string): {
  ok: boolean;
  error?: string;
} {
  const name = rawName.trim().replace(/\s+/g, " ");

  if (name.length < 3 || name.length > 60) {
    return {
      ok: false,
      error: "Nama lengkap harus antara 3 sampai 60 karakter.",
    };
  }

  // Hanya huruf Latin, spasi, titik, apostrof, tanda hubung, dan koma (untuk gelar)
  if (!/^[a-zA-ZÀ-ÿ\s.'’,-]+$/.test(name)) {
    return {
      ok: false,
      error:
        "Nama lengkap hanya boleh berisi huruf (tanpa angka atau simbol aneh).",
    };
  }

  // Tolak pengulangan huruf yang sama 4x berturut-turut (misal: aaaa, hhhh)
  if (/(.)\1{3,}/i.test(name)) {
    return {
      ok: false,
      error: "Format nama tidak valid. Masukkan nama asli kamu.",
    };
  }

  // Harus mengandung minimal 1 huruf vokal
  if (!/[aiueoAIUEO]/.test(name)) {
    return {
      ok: false,
      error: "Format nama tidak valid. Masukkan nama asli kamu.",
    };
  }

  // Tolak deretan konsonan tidak wajar (>= 6 konsonan berturut-turut)
  if (/[bcdfghjklmnpqrstvwxyz]{6,}/i.test(name)) {
    return {
      ok: false,
      error: "Format nama tidak valid. Masukkan nama asli kamu.",
    };
  }

  // Tolak kata tunggal panjang (> 15 huruf) yang biasanya ketikan ngasal
  const words = name.split(" ");
  if (words.length === 1 && name.length > 15) {
    return {
      ok: false,
      error: "Masukkan nama lengkap yang valid (pisahkan dengan spasi).",
    };
  }

  // Tolak kata kunci spam/test
  if (SPAM_NAME_REGEX.test(name)) {
    return {
      ok: false,
      error: "Masukkan nama asli kamu, bukan data uji coba.",
    };
  }

  return { ok: true };
}
