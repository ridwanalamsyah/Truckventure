import type { Metadata } from "next";
import { ArmadaPage } from "@/components/site/Sections";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Armada & Keselamatan · TRUCKVENTURE Overland Bandung",
  description: "White Toyota Hilux Double Cab dan Petrol-Blue Suzuki Jimny milik sendiri, dirawat dan dicek sebelum setiap trip.",
};

export default async function Page() {
  return <ArmadaPage vehicles={(await readDb()).vehicles} />;
}
