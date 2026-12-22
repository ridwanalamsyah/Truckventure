import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/voucher",
  "Gift voucher",
  "Hadiahkan trip offroad atau camping di Bandung. Pilih nominal, transfer, lalu voucher dikirim lewat WhatsApp dan bisa dipakai saat booking."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
