import { tripVehicle } from "@/lib/fleet";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { canAccessFinance, getCurrentAdminUser } from "@/lib/auth";
import { mutateDb, readDb } from "@/lib/store";

export async function GET(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canAccessFinance(user.role)) {
    return NextResponse.json(
      { error: "Laporan keuangan hanya untuk pemilik." },
      { status: 403 }
    );
  }

  const db = await readDb();
  const format = req.nextUrl.searchParams.get("format");

  const rows = db.bookings.map((b) => {
    const pkg = db.packages.find((p) => p.id === b.package_id);
    const veh = tripVehicle(b, db.vehicles);
    const expenses = db.trip_expenses
      .filter((e) => e.booking_id === b.id)
      .reduce((s, e) => s + e.amount, 0);
    return {
      booking_code: b.booking_code,
      trip_date: b.trip_date,
      customer_name: b.customer_name,
      package: pkg?.title_id ?? b.package_id,
      vehicle: veh?.short_name ?? b.vehicle_id,
      status: b.status,
      total_amount: b.total_amount,
      paid_amount: b.paid_amount,
      expenses,
      net_profit: b.paid_amount - expenses,
    };
  });

  if (format === "csv") {
    const header = [
      "booking_code",
      "trip_date",
      "customer_name",
      "package",
      "vehicle",
      "status",
      "total_amount",
      "paid_amount",
      "expenses",
      "net_profit",
    ].join(",");
    const csvLines = rows.map((r) =>
      [
        r.booking_code,
        r.trip_date,
        `"${r.customer_name.replace(/"/g, '""')}"`,
        `"${r.package.replace(/"/g, '""')}"`,
        `"${r.vehicle}"`,
        r.status,
        r.total_amount,
        r.paid_amount,
        r.expenses,
        r.net_profit,
      ].join(",")
    );
    return new NextResponse([header, ...csvLines].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="truckventure-finance-recap.csv"`,
      },
    });
  }

  const totalRevenue = rows.reduce((s, r) => s + r.paid_amount, 0);
  const totalExpenses = rows.reduce((s, r) => s + r.expenses, 0);

  return NextResponse.json({
    total_revenue: totalRevenue,
    total_expenses: totalExpenses,
    net_profit: totalRevenue - totalExpenses,
    rows,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canAccessFinance(user.role)) {
    return NextResponse.json({ error: "Bagian ini hanya untuk pemilik." }, { status: 403 });
  }

  const body = await req.json();
  const bookingId = String(body.booking_id || "");
  const category = ["fuel", "crew_fee", "food", "ticket", "other"].includes(body.category)
    ? body.category
    : "other";
  const amount = Math.max(0, Number(body.amount || 0));
  const notes = String(body.notes || "").trim();

  if (!bookingId || amount <= 0) {
    return NextResponse.json({ error: "Booking dan nominal biaya wajib diisi." }, { status: 400 });
  }

  const expense = await mutateDb(
    (state) => {
      const item = {
        id: `exp-${crypto.randomUUID().slice(0, 8)}`,
        booking_id: bookingId,
        category: category as "fuel" | "crew_fee" | "food" | "ticket" | "other",
        amount,
        notes,
        created_at: new Date().toISOString(),
      };
      state.trip_expenses.unshift(item);
      return item;
    },
    {
      actor_id: user.id,
      actor_name: user.full_name,
      action: "ADD_TRIP_EXPENSE",
      entity_type: "trip_expense",
      entity_id: bookingId,
      payload_json: { category, amount, notes },
    }
  );

  return NextResponse.json({ expense }, { status: 201 });
}
