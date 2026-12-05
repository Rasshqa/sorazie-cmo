import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "sorazie_ziebazoka_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "ziebazoka huha";
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "sorazie-local-fallback-secret"
  );
}

function signToken(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminPassword(input: string): boolean {
  return safeEqual(input.trim(), getAdminPassword());
}

export async function createAdminSessionCookie(): Promise<void> {
  const exp = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `admin:${exp}`;
  const sig = signToken(payload);
  const value = `${payload}.${sig}`;

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  if (!raw) return false;

  const dotIdx = raw.lastIndexOf(".");
  if (dotIdx <= 0) return false;

  const payload = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expectedSig = signToken(payload);

  if (!safeEqual(sig, expectedSig)) return false;

  const parts = payload.split(":");
  if (parts.length !== 2 || parts[0] !== "admin") return false;

  const exp = Number(parts[1]);
  if (Number.isNaN(exp) || Date.now() > exp) return false;

  return true;
}
