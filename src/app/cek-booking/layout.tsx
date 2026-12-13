import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/cek-booking",
  "Cek booking",
  "Lihat status booking, unduh e-ticket, tambah data peserta, atau minta reschedule dengan kode booking dan 4 digit terakhir nomor WhatsApp."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
