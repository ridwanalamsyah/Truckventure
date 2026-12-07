import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { canManageBookingsAndCms, getCurrentAdminUser } from "@/lib/auth";
import { mutateDb } from "@/lib/store";

export async function PATCH(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Forbidden: crew cannot edit packages, prices, or settings." }, { status: 403 });
  }

  const body = await req.json();
  const type = String(body.type || "");

  if (type === "package") {
    const pkg = await mutateDb(
      (state) => {
        const target = state.packages.find((p) => p.id === body.id);
        if (!target) throw new Error("Paket tidak ditemukan.");
        if (body.title_id !== undefined) target.title_id = String(body.title_id);
        if (body.title_en !== undefined) target.title_en = String(body.title_en);
        if (body.base_price_weekday !== undefined) target.base_price_weekday = Math.max(0, Number(body.base_price_weekday));
        if (body.base_price_weekend !== undefined) target.base_price_weekend = Math.max(0, Number(body.base_price_weekend));
        if (body.price_unit === "pax" || body.price_unit === "group") target.price_unit = body.price_unit;
        if (body.is_active !== undefined) target.is_active = Boolean(body.is_active);
        return target;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "UPDATE_PACKAGE",
        entity_type: "package",
        entity_id: String(body.id),
        payload_json: body,
      }
    );
    return NextResponse.json({ package: pkg });
  }

  if (type === "promo") {
    const promo = await mutateDb(
      (state) => {
        if (body.id) {
          const existing = state.promos.find((p) => p.id === body.id);
          if (existing) {
            if (body.is_active !== undefined) existing.is_active = Boolean(body.is_active);
            return existing;
          }
        }
        const created = {
          id: `prm-${crypto.randomUUID().slice(0, 8)}`,
          code: String(body.code || "").trim().toUpperCase(),
          discount_type: body.discount_type === "fixed" ? ("fixed" as const) : ("percent" as const),
          value: Math.max(1, Number(body.value || 10)),
          valid_from: String(body.valid_from || "2026-01-01"),
          valid_until: String(body.valid_until || "2027-12-31"),
          weekday_only: Boolean(body.weekday_only),
          max_uses: Math.max(1, Number(body.max_uses || 100)),
          used_count: 0,
          is_active: true,
        };
        state.promos.unshift(created);
        return created;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "UPSERT_PROMO",
        entity_type: "promo",
        entity_id: String(body.code || body.id || "new"),
        payload_json: body,
      }
    );
    return NextResponse.json({ promo });
  }

  if (type === "settings") {
    const settings = await mutateDb(
      (state) => {
        state.site_settings = {
          ...state.site_settings,
          bank_name: String(body.bank_name ?? state.site_settings.bank_name),
          bank_account_number: String(body.bank_account_number ?? state.site_settings.bank_account_number),
          bank_account_holder: String(body.bank_account_holder ?? state.site_settings.bank_account_holder),
          wa_admin_number: String(body.wa_admin_number ?? state.site_settings.wa_admin_number),
          meta_pixel_id: String(body.meta_pixel_id ?? state.site_settings.meta_pixel_id),
          tiktok_pixel_id: String(body.tiktok_pixel_id ?? state.site_settings.tiktok_pixel_id),
          ga4_id: String(body.ga4_id ?? state.site_settings.ga4_id),
        };
        return state.site_settings;
      },
      {
        actor_id: user.id,
        actor_name: user.full_name,
        action: "UPDATE_SITE_SETTINGS",
        entity_type: "site_settings",
        entity_id: "global",
        payload_json: body,
      }
    );
    return NextResponse.json({ settings });
  }

  return NextResponse.json({ error: "Tipe update tidak dikenali." }, { status: 400 });
}
