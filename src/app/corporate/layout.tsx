import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/corporate",
  "Trip rombongan & perusahaan",
  "Offroad dan camping untuk tim kantor, komunitas, dan keluarga besar di dataran tinggi Bandung. Bisa lebih dari satu mobil, jadwal dan rute disusun bersama."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
