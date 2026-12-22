import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { cloudflareStore } from "./persistence";

/* ─── Rate limiting ────────────────────────────────────────────
 * Fixed-window counter. On Cloudflare the count lives in the database object, so every server
 * shares it. Elsewhere, or if that call fails, each process counts in memory.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  let b: { count: number; resetAt: number } | undefined;
  try {
    b = await cloudflareStore()?.hit(key, windowMs);
  } catch {
    // Count in memory below
  }
  if (!b) {
    const seen = buckets.get(key);
    b = seen && seen.resetAt > now ? { count: seen.count + 1, resetAt: seen.resetAt } : { count: 1, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  return b.count > limit
    ? { ok: false, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) }
    : { ok: true, retryAfterSec: 0 };
}

export async function resetRateLimit(key: string) {
  buckets.delete(key);
  await cloudflareStore()?.clearHits(key).catch(() => undefined);
}

/**
 * The caller's address. Cloudflare sets cf-connecting-ip itself (a client cannot forge it there),
 * so it wins over x-real-ip and x-forwarded-for, whose first entry a client can write.
 */
export function clientIp(req: NextRequest): string {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0].trim() : "") || "local";
}

/** Rate limit + JSON body in one step for public forms. Returns a Response on failure. */
export async function readJsonBody(req: NextRequest, maxBytes = 16 * 1024): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; res: Response }> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) {
    return { ok: false, res: Response.json({ error: "Data terlalu besar." }, { status: 413 }) };
  }
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("bad");
    return { ok: true, body: body as Record<string, unknown> };
  } catch {
    return { ok: false, res: Response.json({ error: "Format data tidak valid." }, { status: 400 }) };
  }
}

/** Short random code from an alphabet without look-alike characters (no 0/O, 1/I/L). */
export function randomCode(length: number): string {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

export function tooMany(retryAfterSec: number) {
  const minutes = Math.max(1, Math.ceil(retryAfterSec / 60));
  return new Response(JSON.stringify({ error: `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.` }), {
    status: 429,
    headers: { "Content-Type": "application/json", "Retry-After": String(retryAfterSec) },
  });
}

/* ─── PIN hashing ──────────────────────────────────────────────── */
const PREFIX = "scrypt:";

export function isHashedPin(stored: string | undefined): boolean {
  return !!stored && stored.startsWith(PREFIX);
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pin, salt, 32).toString("hex");
  return `${PREFIX}${salt}:${hash}`;
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/** Checks a PIN against a stored scrypt hash, or against a legacy plain PIN from the seed. */
export function verifyPin(stored: string | undefined, pin: string): boolean {
  if (!stored || !pin) return false;
  if (!isHashedPin(stored)) return safeEqual(stored, pin);
  const [salt, hash] = stored.slice(PREFIX.length).split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(pin, salt, 32).toString("hex");
  return safeEqual(test, hash);
}

/** New PINs: 6–8 digits (the seed's 4-digit PINs only work until they are changed). */
export function isValidNewPin(pin: string): boolean {
  return /^\d{6,8}$/.test(pin);
}

/* ─── Guest verification ───────────────────────────────────────── */
export function phoneMatchesLast4(phone: string, last4: string): boolean {
  const want = last4.replace(/\D/g, "");
  return want.length === 4 && phone.replace(/\D/g, "").endsWith(want);
}

export function randomToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/* ─── Uploaded proof files ─────────────────────────────────────── */
/** Sniffs the first bytes so a renamed script can't pass as a transfer receipt. */
export function sniffProofType(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: ".png", mime: "image/png" };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: ".jpg", mime: "image/jpeg" };
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return { ext: ".webp", mime: "image/webp" };
  if (buf.toString("ascii", 0, 5) === "%PDF-") return { ext: ".pdf", mime: "application/pdf" };
  const brand = buf.toString("ascii", 4, 12);
  if (brand.startsWith("ftypheic") || brand.startsWith("ftypheix") || brand.startsWith("ftypmif1")) {
    return { ext: ".heic", mime: "image/heic" };
  }
  return null;
}
