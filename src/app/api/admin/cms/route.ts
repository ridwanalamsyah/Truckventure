import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { canManageBookingsAndCms, getCurrentAdminUser } from "@/lib/auth";
import { mutateDb } from "@/lib/store";

export async function PATCH(req: NextRequest) {
  try {
    return await handle(req);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Gagal menyimpan." }, { status: 400 });
  }
}

async function handle(req: NextRequest) {
  const user = await getCurrentAdminUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageBookingsAndCms(user.role)) {
    return NextResponse.json({ error: "Forbidden: crew cannot edit packages, prices, or settings." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const type = String(body.type || "");
  const money = (v: unknown) => {
    const n = Math.round(Number(v));
    if (!Number.isFinite(n) || n < 0 || n > 100_000_000) throw new Error("Harga tidak valid.");
    return n;
  };

  if (type === "package") {
    const pkg = await mutateDb(
      (state) => {
        const target = state.packages.find((p) => p.id === body.id);
        if (!target) throw new Error("Paket tidak ditemukan.");
        if (body.title_id !== undefined) target.title_id = String(body.title_id);
        if (body.title_en !== undefined) target.title_en = String(body.title_en);
        if (body.base_price_weekday !== undefined) target.base_price_weekday = money(body.base_price_weekday);
        if (body.base_price_weekend !== undefined) target.base_price_weekend = money(body.base_price_weekend);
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
        const code = String(body.code || "").trim().toUpperCase();
        if (!/^[A-Z0-9-]{3,30}$/.test(code)) throw new Error("Kode promo 3–30 huruf/angka.");
        if (state.promos.some((p) => p.code === code)) throw new Error("Kode promo sudah dipakai.");
        const isFixed = body.discount_type === "fixed";
        const value = Math.round(Number(body.value || 10));
        if (!Number.isFinite(value) || value < 1 || (!isFixed && value > 100)) throw new Error("Nilai diskon tidak valid.");
        const created = {
          id: `prm-${crypto.randomUUID().slice(0, 8)}`,
          code,
          discount_type: isFixed ? ("fixed" as const) : ("percent" as const),
          value,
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
    // Bank details decide where guests send money: only the owner may change them
    if (user.role !== "owner") {
      return NextResponse.json({ error: "Hanya owner yang bisa mengubah rekening & pengaturan." }, { status: 403 });
    }
    const idOk = (v: unknown) => v === undefined || v === "" || /^[A-Za-z0-9-]{1,40}$/.test(String(v));
    if (!idOk(body.meta_pixel_id) || !idOk(body.tiktok_pixel_id) || !idOk(body.ga4_id)) {
      return NextResponse.json({ error: "ID tracking hanya boleh huruf, angka, dan tanda minus." }, { status: 400 });
    }
    if (body.wa_admin_number !== undefined && !/^62\d{8,13}$/.test(String(body.wa_admin_number))) {
      return NextResponse.json({ error: "Nomor WA admin harus format 62xxxxxxxxxx." }, { status: 400 });
    }
    if (body.meeting_point_maps_url && !/^https:\/\//.test(String(body.meeting_point_maps_url))) {
      return NextResponse.json({ error: "Link Maps harus diawali https://" }, { status: 400 });
    }
    const dp = body.dp_percentage === undefined ? undefined : Math.round(Number(body.dp_percentage));
    if (dp !== undefined && (!Number.isFinite(dp) || dp < 10 || dp > 100)) {
      return NextResponse.json({ error: "DP harus 10–100%." }, { status: 400 });
    }
    const text = (v: unknown, fallback: string, max = 200) => (v === undefined ? fallback : String(v).trim().slice(0, max));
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
          meeting_point_name: text(body.meeting_point_name, state.site_settings.meeting_point_name),
          meeting_point_maps_url: text(body.meeting_point_maps_url, state.site_settings.meeting_point_maps_url, 500),
          qris_note: text(body.qris_note, state.site_settings.qris_note, 300),
          dp_percentage: dp ?? state.site_settings.dp_percentage,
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
