import { NextResponse } from "next/server";
import { backend } from "@/lib/persistence";

export const dynamic = "force-dynamic";

/** For uptime monitors: 200 when the database answers. Says which kind of storage is in use, nothing else. */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const store = backend();
    const { version } = await store.load();
    return NextResponse.json({ ok: version > 0, storage: store.kind }, { status: version > 0 ? 200 : 503, headers });
  } catch (err) {
    console.error("Health check failed.", err);
    return NextResponse.json({ ok: false }, { status: 503, headers });
  }
}
