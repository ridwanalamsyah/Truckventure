import type { Metadata } from "next";
import { cookies } from "next/headers";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { LocaleProvider } from "@/components/LocaleProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { readDb } from "@/lib/store";
import { pageMeta, SITE_NAME, siteUrl } from "@/lib/seo";
import { ContactProvider } from "@/components/ContactProvider";
import { TrackingScripts } from "@/components/TrackingScripts";
import { LOCALE_COOKIE } from "@/lib/i18n";
import type { Locale } from "@/lib/types";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const home = pageMeta(
  "/",
  "Trip 4x4 privat & camping di Bandung",
  "Ekspedisi privat 4x4 & camping dataran tinggi Bandung mulai Rp 400K per orang. Armada milik sendiri: White Toyota Hilux Double Cab & Petrol-Blue Suzuki Jimny."
);

export const metadata: Metadata = {
  ...home,
  metadataBase: new URL(siteUrl()),
  title: { default: `Truckventure · Trip 4x4 privat & camping di Bandung`, template: `%s · ${SITE_NAME}` },
  applicationName: "Truckventure",
  icons: { icon: "/brand/logo_e_mark.png", apple: "/brand/logo_e_mark.png" },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  const initialLocale: Locale = rawLocale === "en" ? "en" : "id";
  const { site_settings: s } = await readDb();
  const contact = { wa: s.wa_admin_number, meetingPoint: s.meeting_point_name, mapsUrl: s.meeting_point_maps_url };

  return (
    <html
      lang={initialLocale}
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[var(--tv-canvas)] text-[var(--tv-ink)] antialiased selection:bg-[var(--tv-ink)] selection:text-[var(--tv-canvas)]">
        <TrackingScripts />
        <LocaleProvider initialLocale={initialLocale}>
          <ContactProvider value={contact}>
            <SiteHeader />
            <main>{children}</main>
            <SiteFooter />
          </ContactProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
