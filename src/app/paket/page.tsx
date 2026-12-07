import type { Metadata } from "next";
import { PaketPage } from "@/components/site/Sections";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Paket Trip · TRUCKVENTURE Overland Bandung",
  description: "Half-day, full-day, 2D1N camp dan custom expedition 4x4 privat di dataran tinggi Bandung. Mulai Rp 400K per orang.",
};

export default async function Page() {
  const db = await readDb();
  const packages = db.packages.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  return <PaketPage packages={packages} />;
}
