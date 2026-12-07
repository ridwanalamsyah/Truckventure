import type { Metadata } from "next";
import { FaqPage } from "@/components/site/Sections";

export const metadata: Metadata = {
  title: "FAQ · TRUCKVENTURE Overland Bandung",
  description: "Pertanyaan umum soal trip 4x4 privat Truckventure: harga per orang, reschedule, cuaca, dan perlengkapan yang perlu dibawa.",
};

export default function Page() {
  return <FaqPage />;
}
