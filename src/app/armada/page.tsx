import type { Metadata } from "next";
import { ArmadaPage } from "@/components/site/Sections";
import { readDb } from "@/lib/store";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta(
  "/armada",
  "Armada & keselamatan",
  "White Toyota Hilux Double Cab dan Petrol-Blue Suzuki Jimny milik sendiri, dirawat dan dicek sebelum setiap trip, dengan driver berpengalaman."
);

export default async function Page() {
  return <ArmadaPage vehicles={(await readDb()).vehicles} />;
}
