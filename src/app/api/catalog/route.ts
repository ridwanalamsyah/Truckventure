import { NextResponse } from "next/server";
import { expireOverdueHolds, readDb, publicSettings } from "@/lib/store";

export async function GET() {
  await expireOverdueHolds();
  const db = await readDb();

  return NextResponse.json({
    packages: db.packages.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order),
    addons: db.addons.filter((a) => a.is_active),
    vehicles: db.vehicles,
    settings: publicSettings(db.site_settings),
  });
}
