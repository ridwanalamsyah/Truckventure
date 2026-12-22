import crypto from "node:crypto";
import { cookies } from "next/headers";
import { readDb } from "./store";
import { safeEqual } from "./security";
import type { UserProfile, UserRole } from "./types";

export const ADMIN_COOKIE = "tv_admin_session";
/** Admin sessions last 3 days, then the PIN is asked again. */
export const SESSION_TTL_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * ADMIN_SESSION_SECRET from the environment when set (recommended in production). Otherwise the
 * random secret this installation generated for itself on first run and keeps in its data file.
 */
let cachedSecret: string | null = null;
async function getSecret(): Promise<string> {
  const env = process.env.ADMIN_SESSION_SECRET || "";
  // Ignore a short or copied-from-the-example value: anyone could forge sessions with it
  if (env.length >= 24 && env !== "truckventure-dev-secret-change-in-prod") return env;
  if (!cachedSecret) cachedSecret = (await readDb()).secrets?.session_secret ?? null;
  return cachedSecret ?? "truckventure-dev-only";
}

async function sign(payload: string): Promise<string> {
  return crypto.createHmac("sha256", await getSecret()).update(payload).digest("hex");
}

export async function createSessionToken(userId: string, role: UserRole, now = Date.now()): Promise<string> {
  const payload = Buffer.from(JSON.stringify({ userId, role, iat: now, exp: now + SESSION_TTL_MS })).toString(
    "base64url"
  );
  return `${payload}.${await sign(payload)}`;
}

export async function verifySessionToken(
  token: string | undefined,
  now = Date.now()
): Promise<{ userId: string; role: UserRole } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!safeEqual(await sign(payload), sig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      userId: string;
      role: UserRole;
      exp?: number;
    };
    if (!parsed.userId || !parsed.role) return null;
    if (!parsed.exp || parsed.exp < now) return null;
    return { userId: parsed.userId, role: parsed.role };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAgeSec = SESSION_TTL_MS / 1000) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSec,
  };
}

export async function getCurrentAdminUser(): Promise<UserProfile | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return null;
  const db = await readDb();
  const user = db.users_profiles.find((u) => u.id === session.userId) ?? null;
  // A role change takes effect immediately: the stored role wins over the one in the token
  return user;
}

/** Strips the PIN hash before a profile leaves the server. */
export function publicUser(u: UserProfile) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { pin, ...rest } = u;
  return rest;
}

export function canAccessFinance(role: UserRole): boolean {
  return role === "owner";
}

export function canManageBookingsAndCms(role: UserRole): boolean {
  return role === "owner" || role === "admin_cs";
}

export function canAccessCrewOps(role: UserRole): boolean {
  return role === "owner" || role === "admin_cs" || role === "crew";
}
