import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, createSessionToken, getCurrentAdminUser } from "@/lib/auth";
import { readDb } from "@/lib/store";

export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      role: user.role,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
    },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = String(body.email || "").trim().toLowerCase();
  const pin = String(body.pin || "").trim();

  const db = readDb();
  const user = db.users_profiles.find(
    (u) => u.email.toLowerCase() === email && (!u.pin || u.pin === pin)
  );

  if (!user) {
    return NextResponse.json({ error: "Email atau PIN tidak cocok." }, { status: 401 });
  }

  const token = createSessionToken(user.id, user.role);
  const res = NextResponse.json({
    user: {
      id: user.id,
      role: user.role,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
    },
  });

  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
