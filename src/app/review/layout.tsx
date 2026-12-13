import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/review",
  "Tulis ulasan",
  "Sudah ikut trip Truckventure? Ceritakan pengalaman Anda. Ulasan dibaca tim dulu sebelum tampil di website."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
