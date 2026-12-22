import type { Metadata } from "next";
import { PaketPage } from "@/components/site/Sections";
import { readDb } from "@/lib/store";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta(
  "/paket",
  "Paket trip & harga",
  "Harga dan isi paket offroad setengah hari, seharian ke curug, camping 2 hari 1 malam, dan konvoi dua mobil di dataran tinggi Bandung."
);

export default async function Page() {
  const db = await readDb();
  const packages = db.packages.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  return <PaketPage packages={packages} />;
}
