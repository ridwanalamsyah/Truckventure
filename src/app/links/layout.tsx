import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/links",
  "Links",
  "Semua tautan Truckventure di satu tempat: cek jadwal dan booking, paket trip, dan WhatsApp admin."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
