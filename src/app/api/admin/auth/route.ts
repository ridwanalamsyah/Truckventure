import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  createSessionToken,
  getCurrentAdminUser,
  publicUser,
  sessionCookieOptions,
} from "@/lib/auth";
import { mutateDb, readDb } from "@/lib/store";
import {
  clientIp,
  hashPin,
  isHashedPin,
  isValidNewPin,
  rateLimit,
  resetRateLimit,
  tooMany,
  verifyPin,
} from "@/lib/security";
import { DEMO_PINS } from "@/lib/seed";
import type { UserProfile } from "@/lib/types";

/** Failed logins per account (stored, so every instance sees them) before a cool-down. */
const ACCOUNT_LOCK_AFTER = 10;

const LOGIN_LIMIT = 6; // attempts
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function userPayload(u: UserProfile) {
  // A PIN still stored in plain text is the seed default: the panel asks to change it
  return { ...publicUser(u), needs_pin_change: !isHashedPin(u.pin) };
}

export async function GET() {
  const user = await getCurrentAdminUser();
  return NextResponse.json({ user: user ? userPayload(user) : null });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const pin = String(body.pin || "").trim();

  // Two windows: per address+account (stops PIN guessing) and per address (stops account spraying)
  const ip = clientIp(req);
  const perAccount = await rateLimit(`login:${ip}:${email}`, LOGIN_LIMIT, LOGIN_WINDOW_MS);
  const perIp = await rateLimit(`login:${ip}`, LOGIN_LIMIT * 3, LOGIN_WINDOW_MS);
  if (!perAccount.ok) return tooMany(perAccount.retryAfterSec);
  if (!perIp.ok) return tooMany(perIp.retryAfterSec);

  const db = await readDb();
  const now = Date.now();
  const failures = db.login_failures?.[email];
  if (failures && failures.count >= ACCOUNT_LOCK_AFTER && now - failures.first_at < LOGIN_WINDOW_MS) {
    return tooMany(Math.ceil((failures.first_at + LOGIN_WINDOW_MS - now) / 1000));
  }
  const user = db.users_profiles.find((u) => u.email.toLowerCase() === email);

  if (!user || !verifyPin(user.pin, pin)) {
    if (email) {
      await mutateDb((state) => {
        const map = (state.login_failures ??= {});
        const prev = map[email];
        map[email] =
          prev && now - prev.first_at < LOGIN_WINDOW_MS
            ? { count: prev.count + 1, first_at: prev.first_at }
            : { count: 1, first_at: now };
      }).catch(() => undefined);
    }
    return NextResponse.json({ error: "Email atau PIN tidak cocok." }, { status: 401 });
  }

  // The demo PINs are public (they are in the repository): never let them in on a live site
  if (process.env.NODE_ENV === "production" && user.pin && !isHashedPin(user.pin) && DEMO_PINS.includes(user.pin)) {
    return NextResponse.json(
      {
        error:
          "PIN demo tidak berlaku di situs live. Isi TV_OWNER_PIN / TV_CS_PIN / TV_CREW_PIN di environment server, atau minta owner mengatur PIN baru.",
      },
      { status: 403 }
    );
  }

  await resetRateLimit(`login:${ip}:${email}`);
  if (failures) {
    await mutateDb((state) => {
      delete state.login_failures?.[email];
    }).catch(() => undefined);
  }

  const res = NextResponse.json({ user: userPayload(user) });
  res.cookies.set(ADMIN_COOKIE, await createSessionToken(user.id, user.role), sessionCookieOptions());
  return res;
}

/** Change your own PIN. The owner may also reset a teammate's PIN by passing user_id. */
export async function PATCH(req: NextRequest) {
  const me = await getCurrentAdminUser();
  if (!me) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const targetId = String(body.user_id || me.id);
  const currentPin = String(body.current_pin || "").trim();
  const newPin = String(body.new_pin || "").trim();

  if (!isValidNewPin(newPin)) {
    return NextResponse.json({ error: "PIN baru harus 6–8 angka." }, { status: 400 });
  }

  const ip = clientIp(req);
  const limit = await rateLimit(`pin:${ip}:${me.id}`, LOGIN_LIMIT, LOGIN_WINDOW_MS);
  if (!limit.ok) return tooMany(limit.retryAfterSec);

  const resettingOther = targetId !== me.id;
  if (resettingOther && me.role !== "owner") {
    return NextResponse.json({ error: "Hanya owner yang bisa mengganti PIN orang lain." }, { status: 403 });
  }
  // Your own PIN, or the owner's PIN when resetting someone else, must be confirmed
  if (!verifyPin(me.pin, currentPin)) {
    return NextResponse.json({ error: "PIN saat ini salah." }, { status: 401 });
  }

  try {
    const updated = await mutateDb(
      (state) => {
        const target = state.users_profiles.find((u) => u.id === targetId);
        if (!target) throw new Error("Akun tidak ditemukan.");
        target.pin = hashPin(newPin);
        return target;
      },
      {
        actor_id: me.id,
        actor_name: me.full_name,
        action: resettingOther ? "RESET_PIN" : "CHANGE_PIN",
        entity_type: "user",
        entity_id: targetId,
        payload_json: {},
      }
    );
    return NextResponse.json({ user: userPayload(updated) });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan PIN." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", sessionCookieOptions(0));
  return res;
}
