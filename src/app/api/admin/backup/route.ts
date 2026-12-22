import { NextResponse } from "next/server";
import { canAccessFinance, getCurrentAdminUser } from "@/lib/auth";
import { todayWib } from "@/lib/dates";
import { readDb } from "@/lib/store";

/** Owner only: every booking, guest, payment and setting as one JSON file, without PINs or secrets. */
export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canAccessFinance(user.role)) return NextResponse.json({ error: "Hanya owner yang bisa mengunduh backup." }, { status: 403 });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { secrets, login_failures, users_profiles, site_settings, ...rest } = await readDb();
  const backup = {
    ...rest,
    site_settings: { ...site_settings, calendar_feed_token: undefined },
    users_profiles: users_profiles.map(({ id, role, full_name, phone, email }) => ({ id, role, full_name, phone, email })),
  };
  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="truckventure-backup-${todayWib()}.json"`,
    },
  });
}
