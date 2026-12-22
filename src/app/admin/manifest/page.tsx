import { tripVehicle } from "@/lib/fleet";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/auth";
import { addDaysStr, clockTime } from "@/lib/dates";
import { formatIDR, formatTripDate } from "@/lib/i18n";
import { bookingEndDate, readDb } from "@/lib/store";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manifest", robots: { index: false } };

function todayWib() {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Day manifest for the crew: every trip on the road that day, who is on board, health
 * notes, emergency contacts and what is still to be collected. Prints on one A4 sheet.
 */
export default async function ManifestPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await getCurrentAdminUser();
  if (!user) redirect("/admin");

  const sp = await searchParams;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayWib();
  const db = await readDb();

  // A camp that started yesterday is still on the road today
  const trips = db.bookings
    .filter((b) => !["cancelled", "expired"].includes(b.status))
    .filter((b) => b.trip_date <= date && bookingEndDate(db, b) >= date)
    .sort((a, b) => a.vehicle_id.localeCompare(b.vehicle_id));

  const totalPeople = trips.reduce((n, b) => n + b.pax_count, 0);

  return (
    <div className="mx-auto max-w-[52rem] px-5 py-8 print:max-w-none print:px-0 print:py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex gap-2">
          <Link href={`/admin/manifest?date=${addDaysStr(date, -1)}`} className="tv-btn tv-btn-secondary tv-btn-sm">
            ← Kemarin
          </Link>
          <Link href={`/admin/manifest?date=${addDaysStr(date, 1)}`} className="tv-btn tv-btn-secondary tv-btn-sm">
            Besok →
          </Link>
        </div>
        <div className="flex gap-2">
          <Link href="/admin" className="tv-btn tv-btn-secondary tv-btn-sm">
            Panel
          </Link>
          <PrintButton />
        </div>
      </div>

      <header className="mt-8 border-b-2 border-[var(--tv-ink)] pb-4 print:mt-0">
        <p className="text-[12px] tracking-[0.12em] text-[var(--tv-ink-muted)]">TRUCKVENTURE · MANIFEST HARIAN</p>
        <h1 className="mt-1 text-[28px] font-medium tracking-[-0.02em] text-[var(--tv-ink)]">{formatTripDate(date, "id")}</h1>
        <p className="tv-num mt-1 text-[14px] text-[var(--tv-ink-muted)]">
          {trips.length} trip · {totalPeople} orang · Titik kumpul: {db.site_settings.meeting_point_name}
        </p>
      </header>

      {trips.length === 0 && <p className="tv-body mt-10">Tidak ada trip di tanggal ini.</p>}

      {trips.map((b) => {
        const pkg = db.packages.find((p) => p.id === b.package_id);
        const veh = tripVehicle(b, db.vehicles);
        const crew = b.crew_id ? db.users_profiles.find((u) => u.id === b.crew_id) : null;
        const people = b.participants ?? [];
        const remaining = Math.max(0, b.total_amount - b.paid_amount);
        const dayNo = b.trip_date === date ? 1 : 2;
        return (
          <section key={b.id} className="mt-8 break-inside-avoid border-b border-[var(--tv-border)] pb-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="text-[19px] font-medium text-[var(--tv-ink)]">
                {veh?.short_name} <span className="tv-num text-[14px] text-[var(--tv-ink-muted)]">{veh?.plate_number}</span>
              </h2>
              <p className="tv-num text-[14px] text-[var(--tv-ink-muted)]">
                {b.booking_code} · {pkg?.title_id}
                {pkg && bookingEndDate(db, b) !== b.trip_date ? ` · hari ${dayNo}` : ""}
                {clockTime(pkg?.itinerary_json[0]?.time) && dayNo === 1 ? ` · kumpul ${clockTime(pkg?.itinerary_json[0]?.time)}` : ""}
              </p>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[14px] sm:grid-cols-4">
              <Cell k="Pemesan" v={`${b.customer_name} · ${b.customer_phone}`} wide />
              <Cell k="Driver" v={crew?.full_name ?? "Belum ditugaskan"} />
              <Cell k="Sisa bayar" v={remaining > 0 ? formatIDR(remaining) : "Lunas"} warn={remaining > 0} />
              <Cell k="Kontak darurat" v={b.emergency_contact} wide />
              {b.dietary_notes && <Cell k="Catatan" v={b.dietary_notes} wide warn />}
            </dl>

            <table className="mt-4 w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[var(--tv-ink)] text-[12px] text-[var(--tv-ink-muted)]">
                  <th className="w-8 py-1.5 font-normal">#</th>
                  <th className="py-1.5 font-normal">Nama</th>
                  <th className="py-1.5 font-normal">WhatsApp</th>
                  <th className="py-1.5 font-normal">Kesehatan / alergi</th>
                  <th className="w-12 py-1.5 text-center font-normal">Hadir</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: b.pax_count }).map((_, i) => {
                  const p = people[i];
                  return (
                    <tr key={i} className="border-b border-[var(--tv-border)] align-top">
                      <td className="tv-num py-2 text-[var(--tv-ink-muted)]">{i + 1}</td>
                      <td className="py-2 text-[var(--tv-ink)]">
                        {p ? p.name : <span className="text-[var(--tv-ink-faint)]">belum diisi</span>}
                        {p?.is_child && <span className="ml-1.5 text-[12px] text-[var(--tv-ink-muted)]">(anak)</span>}
                      </td>
                      <td className="tv-num py-2 text-[var(--tv-ink-muted)]">{p?.phone ?? ""}</td>
                      <td className="py-2 text-[var(--tv-terracotta)]">{p?.notes ?? ""}</td>
                      <td className="py-2 text-center">
                        <span className="inline-block h-4 w-4 border border-[var(--tv-ink-muted)]" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}

function Cell({ k, v, wide, warn }: { k: string; v: string; wide?: boolean; warn?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-[12px] text-[var(--tv-ink-muted)]">{k}</dt>
      <dd className={`tv-num ${warn ? "text-[var(--tv-terracotta)]" : "text-[var(--tv-ink)]"}`}>{v}</dd>
    </div>
  );
}
