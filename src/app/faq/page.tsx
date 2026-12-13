import type { Metadata } from "next";
import { FaqPage } from "@/components/site/Sections";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/faq",
  "Pertanyaan umum",
  "Pertanyaan umum soal trip 4x4 privat Truckventure: harga per orang, pembayaran, reschedule, cuaca, dan perlengkapan yang perlu dibawa."
);

export default function Page() {
  return <FaqPage />;
}
