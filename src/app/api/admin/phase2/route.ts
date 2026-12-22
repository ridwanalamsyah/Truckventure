import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { canManageBookingsAndCms, getCurrentAdminUser } from "@/lib/auth";
import { mutateDb } from "@/lib/store";

export async function POST(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Akun ini tidak punya akses ke bagian ini." }, { status: 403 });
  }

  const body = await req.json();
  const type = String(body.type || "");

  if (type === "referral_partner") {
    const code = String(body.code || "").trim().toUpperCase();
    const partnerName = String(body.partner_name || "").trim();
    if (!code || !partnerName) {
      return NextResponse.json({ error: "Kode dan nama partner wajib diisi." }, { status: 400 });
    }
    const partner = await mutateDb(
      (state) => {
        const item = {
          id: `ref-${crypto.randomUUID().slice(0, 8)}`,
          code,
          partner_name: partnerName,
          category: (["hotel", "villa", "cafe", "creator", "other"].includes(body.category)
            ? body.category
            : "other") as "hotel" | "villa" | "cafe" | "creator" | "other",
          contact_phone: String(body.contact_phone || "").trim(),
          commission_type: body.commission_type === "fixed" ? ("fixed" as const) : ("percent" as const),
          commission_value: Math.max(0, Number(body.commission_value || 10)),
          is_active: true,
          created_at: new Date().toISOString(),
        };
        state.referral_partners.unshift(item);
        return item;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "CREATE_REFERRAL_PARTNER",
        entity_type: "referral_partner",
        entity_id: code,
        payload_json: body,
      }
    );
    return NextResponse.json({ partner }, { status: 201 });
  }

  if (type === "field_note") {
    const titleId = String(body.title_id || "").trim();
    const titleEn = String(body.title_en || titleId).trim();
    const slug =
      String(body.slug || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-") ||
      titleId
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    if (!titleId || !slug) {
      return NextResponse.json({ error: "Judul artikel wajib diisi." }, { status: 400 });
    }

    const note = await mutateDb(
      (state) => {
        const item = {
          id: `fn-${crypto.randomUUID().slice(0, 8)}`,
          slug,
          title_id: titleId,
          title_en: titleEn,
          excerpt_id: String(body.excerpt_id || "").trim(),
          excerpt_en: String(body.excerpt_en || body.excerpt_id || "").trim(),
          body_id: String(body.body_id || "").trim(),
          body_en: String(body.body_en || body.body_id || "").trim(),
          location_label: String(body.location_label || "Bandung Highlands").trim(),
          read_minutes: Math.max(1, Number(body.read_minutes || 4)),
          is_published: true,
          published_at: new Date().toISOString(),
        };
        state.field_notes.unshift(item);
        return item;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "PUBLISH_FIELD_NOTE",
        entity_type: "field_note",
        entity_id: slug,
        payload_json: { titleId, slug },
      }
    );
    return NextResponse.json({ note }, { status: 201 });
  }

  return NextResponse.json({ error: "Tipe tidak dikenali." }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Sesi habis. Masuk lagi." }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Akun ini tidak punya akses ke bagian ini." }, { status: 403 });
  }

  const body = await req.json();
  const type = String(body.type || "");

  if (type === "moderate_review") {
    const id = String(body.id || "");
    const status = body.status === "approved" ? "approved" : "rejected";
    const review = await mutateDb(
      (state) => {
        const target = state.reviews.find((r) => r.id === id);
        if (!target) throw new Error("Review tidak ditemukan.");
        target.status = status;
        return target;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "MODERATE_REVIEW",
        entity_type: "review",
        entity_id: id,
        payload_json: { status },
      }
    );
    return NextResponse.json({ review });
  }

  if (type === "voucher_status") {
    const id = String(body.id || "");
    const status = ["active", "expired", "pending_payment"].includes(body.status)
      ? body.status
      : "active";
    const voucher = await mutateDb(
      (state) => {
        const target = state.gift_vouchers.find((v) => v.id === id);
        if (!target) throw new Error("Voucher tidak ditemukan.");
        target.status = status as "active" | "expired" | "pending_payment";
        return target;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "UPDATE_VOUCHER_STATUS",
        entity_type: "gift_voucher",
        entity_id: id,
        payload_json: { status },
      }
    );
    return NextResponse.json({ voucher });
  }

  if (type === "toggle_partner") {
    const id = String(body.id || "");
    const partner = await mutateDb((state) => {
      const target = state.referral_partners.find((p) => p.id === id);
      if (!target) throw new Error("Partner tidak ditemukan.");
      target.is_active = !target.is_active;
      return target;
    });
    return NextResponse.json({ partner });
  }

  if (type === "waitlist_notified") {
    const id = String(body.id || "");
    const lead = await mutateDb((state) => {
      const target = state.waitlist_leads.find((w) => w.id === id);
      if (!target) throw new Error("Waitlist tidak ditemukan.");
      target.notified = true;
      return target;
    });
    return NextResponse.json({ lead });
  }

  if (type === "corporate_status") {
    const id = String(body.id || "");
    const status = ["new", "contacted", "quoted", "confirmed", "archived"].includes(body.status)
      ? body.status
      : "contacted";
    const inquiry = await mutateDb(
      (state) => {
        const target = state.corporate_inquiries.find((c) => c.id === id);
        if (!target) throw new Error("Corporate inquiry tidak ditemukan.");
        target.status = status as "new" | "contacted" | "quoted" | "confirmed" | "archived";
        return target;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "UPDATE_CORPORATE_INQUIRY",
        entity_type: "corporate_inquiry",
        entity_id: id,
        payload_json: { status },
      }
    );
    return NextResponse.json({ inquiry });
  }

  return NextResponse.json({ error: "Tipe aksi tidak dikenali." }, { status: 400 });
}
