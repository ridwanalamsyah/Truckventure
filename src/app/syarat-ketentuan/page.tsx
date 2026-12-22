import type { Metadata } from "next";
import { TermsPage } from "@/components/site/TermsPage";
import { readDb } from "@/lib/store";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta(
  "/syarat-ketentuan",
  "Syarat, pembatalan & privasi",
  "Aturan DP dan pelunasan, ganti tanggal, pembatalan, cuaca buruk, dan cara Truckventure memakai data Anda."
);

export default async function Page() {
  const s = (await readDb()).site_settings;
  return <TermsPage dp={s.dp_percentage || 30} meetingPoint={s.meeting_point_name} tracking={Boolean(s.ga4_id || s.meta_pixel_id || s.tiktok_pixel_id)} />;
}
