import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { LocaleProvider } from "@/components/LocaleProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TrackingScripts } from "@/components/TrackingScripts";
import { LOCALE_COOKIE } from "@/lib/i18n";
import type { Locale } from "@/lib/types";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TRUCKVENTURE · Overland Bandung — Beyond the Paved.",
  description:
    "Operator ekspedisi privat 4x4 & highland camping di Bandung mulai Rp 400K. Armada milik sendiri: White Toyota Hilux Double Cab & Petrol-Blue Suzuki Jimny.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  const initialLocale: Locale = rawLocale === "en" ? "en" : "id";

  return (
    <html
      lang={initialLocale}
      className={`${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[var(--tv-canvas)] text-[var(--tv-ink)] antialiased">
        <TrackingScripts />
        <LocaleProvider initialLocale={initialLocale}>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </LocaleProvider>
      </body>
    </html>
  );
}
