import type { Metadata } from "next";
import { FaqPage } from "@/components/site/Sections";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/faq",
  "Pertanyaan umum",
  "Cara bayar, ganti tanggal, pembatalan, cuaca, dan barang yang perlu dibawa untuk trip Truckventure di Bandung."
);

export default function Page() {
  return <FaqPage />;
}
