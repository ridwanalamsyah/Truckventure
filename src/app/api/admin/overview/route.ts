import { NextResponse } from "next/server";
import { canAccessFinance, canManageBookingsAndCms, getCurrentAdminUser, publicUser } from "@/lib/auth";
import { isHashedPin } from "@/lib/security";
import { expireOverdueHolds, readDb } from "@/lib/store";

export async function GET() {
  const user = await getCurrentAdminUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  }

  await expireOverdueHolds();
  const db = await readDb();

  // Crew role: strictly operational fields ONLY, zero financial figures
  if (user.role === "crew") {
    const crewBookings = db.bookings
      .filter((b) => b.crew_id === user.id || b.status === "paid" || b.status === "dp_confirmed")
      .map((b) => ({
        id: b.id,
        booking_code: b.booking_code,
        package_id: b.package_id,
        vehicle_id: b.vehicle_id,
        all_vehicles: b.all_vehicles,
        crew_id: b.crew_id,
        trip_date: b.trip_date,
        pax_count: b.pax_count,
        customer_name: b.customer_name,
        customer_phone: b.customer_phone,
        dietary_notes: b.dietary_notes,
        emergency_contact: b.emergency_contact,
        status: b.status,
        // Who is on board (names, health notes) for the driver; no payment figures
        participants: b.participants ?? [],
        group_token: b.group_token,
      }));

    return NextResponse.json({
      user: { id: user.id, role: user.role, full_name: user.full_name, needs_pin_change: !isHashedPin(user.pin) },
      bookings: crewBookings,
      packages: db.packages.map((p) => ({
        id: p.id,
        title_id: p.title_id,
        title_en: p.title_en,
        duration_label: p.duration_label,
      })),
      vehicles: db.vehicles,
      checklists: db.trip_checklists,
      meeting_point: {
        name: db.site_settings.meeting_point_name,
        maps_url: db.site_settings.meeting_point_maps_url,
      },
      calendar_feed_url: `/api/calendar/feed.ics?token=${encodeURIComponent(
        db.site_settings.calendar_feed_token ?? ""
      )}&crew_id=${encodeURIComponent(user.id)}`,
    });
  }

  const revenue = db.bookings
    .filter((b) => ["dp_confirmed", "paid", "completed"].includes(b.status))
    .reduce((sum, b) => sum + b.paid_amount, 0);

  const totalExpenses = db.trip_expenses.reduce((sum, e) => sum + e.amount, 0);

  const referralStats = db.referral_partners.map((partner) => {
    const matched = db.bookings.filter(
      (b) =>
        b.referral_code?.toUpperCase() === partner.code.toUpperCase() &&
        !["cancelled", "expired"].includes(b.status)
    );
    return {
      ...partner,
      bookings_count: matched.length,
      total_commission: matched.reduce((s, b) => s + (b.referral_commission || 0), 0),
    };
  });

  return NextResponse.json({
    user: { id: user.id, role: user.role, full_name: user.full_name, needs_pin_change: !isHashedPin(user.pin) },
    bookings: db.bookings,
    booking_addons: db.booking_addons,
    payments: db.payments,
    packages: db.packages,
    addons: db.addons,
    vehicles: db.vehicles,
    vehicle_blocks: db.vehicle_blocks,
    checklists: db.trip_checklists,
    promos: db.promos,
    waitlist_leads: db.waitlist_leads,
    corporate_inquiries: db.corporate_inquiries,
    crew_members: db.users_profiles.map((u) => ({ ...publicUser(u), needs_pin_change: !isHashedPin(u.pin) })),
    settings: canManageBookingsAndCms(user.role) ? db.site_settings : null,
    referral_partners: referralStats,
    gift_vouchers: db.gift_vouchers,
    reviews: db.reviews,
    field_notes: db.field_notes,
    calendar_feed_url: `/api/calendar/feed.ics?token=${encodeURIComponent(
      db.site_settings.calendar_feed_token ?? ""
    )}`,
    // Financial profit & audit logs strictly for Owner
    finance: canAccessFinance(user.role)
      ? {
          revenue,
          total_expenses: totalExpenses,
          net_profit: revenue - totalExpenses,
          expenses: db.trip_expenses,
        }
      : null,
    audit_logs: canAccessFinance(user.role) ? db.audit_logs.slice(0, 50) : [],
  });
}
