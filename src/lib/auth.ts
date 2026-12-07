import crypto from "node:crypto";
import { cookies } from "next/headers";
import { readDb } from "./store";
import type { UserProfile, UserRole } from "./types";

export const ADMIN_COOKIE = "tv_admin_session";

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "truckventure-dev-secret-change-in-prod";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
}

export function createSessionToken(userId: string, role: UserRole): string {
  const payload = Buffer.from(JSON.stringify({ userId, role, iat: Date.now() })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): { userId: string; role: UserRole } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (sign(payload) !== sig) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      userId: string;
      role: UserRole;
    };
    if (!parsed.userId || !parsed.role) return null;
    return { userId: parsed.userId, role: parsed.role };
  } catch {
    return null;
  }
}

export async function getCurrentAdminUser(): Promise<UserProfile | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  const session = verifySessionToken(token);
  if (!session) return null;
  const db = readDb();
  return db.users_profiles.find((u) => u.id === session.userId) ?? null;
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
