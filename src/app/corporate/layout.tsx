import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/corporate",
  "Trip corporate & gathering",
  "Trip 4x4 privat untuk tim kantor, outing, dan gathering di dataran tinggi Bandung. Beberapa mobil sekaligus, jadwal dan rute bisa diatur."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
