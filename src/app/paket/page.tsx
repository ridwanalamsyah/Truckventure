import type { Metadata } from "next";
import { PaketPage } from "@/components/site/Sections";
import { readDb } from "@/lib/store";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta(
  "/paket",
  "Paket trip & harga",
  "Half-day, full-day, 2D1N camp dan custom expedition 4x4 privat di dataran tinggi Bandung. Mulai Rp 400K per orang, satu mobil satu rombongan."
);

export default async function Page() {
  const db = await readDb();
  const packages = db.packages.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  return <PaketPage packages={packages} />;
}
