import type { Metadata } from "next";
import { ArmadaPage } from "@/components/site/Sections";
import { readDb } from "@/lib/store";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta(
  "/armada",
  "Armada",
  "Toyota Hilux dan Suzuki Jimny 4x4 yang dipakai trip Truckventure, kapasitasnya, dan apa saja yang dicek sebelum berangkat."
);

export default async function Page() {
  return <ArmadaPage vehicles={(await readDb()).vehicles} />;
}
