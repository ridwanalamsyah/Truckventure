import crypto from "node:crypto";
import { createInitialSeed } from "./seed";
import { maxGuests } from "./fleet";
import type { DatabaseState } from "./types";

/**
 * One-off refresh of the text and example details a live site was first filled with.
 *
 * The seed only fills an empty database, so better wording there never reaches a site that is
 * already running. This lists a fingerprint of every value earlier seeds shipped: a field is
 * replaced only while it still holds one of those, so anything edited in the panel is kept.
 */
const SHIPPED: Record<string, string> = {
  "add-bbq.name_en": "6e5bc57e35",
  "add-bbq.name_id": "5a6eb37b0a",
  "add-drone.name_en": "c6f7adfe16",
  "add-drone.name_id": "cd5aabe379",
  "add-gear.name_en": "b1fe746e11",
  "add-gear.name_id": "ebad2623c3",
  "add-merch.name_en": "2b48bdd49a",
  "add-merch.name_id": "2b48bdd49a",
  "add-pickup.name_en": "30f41013c3",
  "add-pickup.name_id": "14eb3c076b",
  "fn-01.body_en": "ad4d087940 ebaf2b5521",
  "fn-01.body_id": "907ab893ea e3492c1d45",
  "fn-01.excerpt_en": "0c5b394f98",
  "fn-01.excerpt_id": "908121aacb",
  "fn-01.location_label": "d4fdca1e5d",
  "fn-01.read_minutes": "1b64538924",
  "fn-01.title_en": "ad9a7acb58",
  "fn-01.title_id": "e097b88aa5",
  "fn-02.body_en": "4d0cdb6fc7",
  "fn-02.body_id": "dca1195b08",
  "fn-02.excerpt_en": "3ba3c56a87",
  "fn-02.excerpt_id": "42156ced62",
  "fn-02.location_label": "48cae7d6d6",
  "fn-02.read_minutes": "77de68daec",
  "fn-02.title_en": "d13c1d0491",
  "fn-02.title_id": "cddb0f4446",
  "fn-03.body_en": "810daae156",
  "fn-03.body_id": "35980cd735",
  "fn-03.excerpt_en": "347a16d034",
  "fn-03.excerpt_id": "d2c2a15bf4",
  "fn-03.location_label": "bddd89c36d",
  "fn-03.read_minutes": "77de68daec",
  "fn-03.title_en": "808c504052",
  "fn-03.title_id": "bbd51a60d1",
  "pkg-2d1n.badge_en": "f45d2ef9ac",
  "pkg-2d1n.badge_id": "30ee5db9e7",
  "pkg-2d1n.inclusions_en": "5f6432ee00",
  "pkg-2d1n.inclusions_id": "38868b41a4",
  "pkg-2d1n.itinerary_json": "da6dd7510d",
  "pkg-2d1n.summary_en": "e566b10876",
  "pkg-2d1n.summary_id": "cbf4c07833",
  "pkg-2d1n.title_en": "e7edc54e93",
  "pkg-2d1n.title_id": "e7edc54e93",
  "pkg-custom.badge_en": "6ded4764e4",
  "pkg-custom.badge_id": "fb82923ae2",
  "pkg-custom.inclusions_en": "b71e1d0c13",
  "pkg-custom.inclusions_id": "a397bb2d06",
  "pkg-custom.itinerary_json": "336f56ccb5",
  "pkg-custom.summary_en": "2599743b32",
  "pkg-custom.summary_id": "48ae6ba491",
  "pkg-custom.title_en": "c50f983be4",
  "pkg-custom.title_id": "c50f983be4",
  "pkg-fullday.badge_en": "2c046e3a34",
  "pkg-fullday.badge_id": "84814576d9",
  "pkg-fullday.inclusions_en": "b0aead7d70",
  "pkg-fullday.inclusions_id": "08ed2d36a4",
  "pkg-fullday.itinerary_json": "3a002a73c5",
  "pkg-fullday.summary_en": "8873f15818",
  "pkg-fullday.summary_id": "1c7f1320dc",
  "pkg-fullday.title_en": "7fcd55b2ed",
  "pkg-fullday.title_id": "16205917b5",
  "pkg-halfday.badge_en": "3d1491c7b3 662a24fc10",
  "pkg-halfday.badge_id": "6d3dde9b7b 967e566940",
  "pkg-halfday.inclusions_en": "cf3d5cf75f",
  "pkg-halfday.inclusions_id": "b19d81a9a9",
  "pkg-halfday.itinerary_json": "8b57e7b3c3",
  "pkg-halfday.summary_en": "85d6120bce",
  "pkg-halfday.summary_id": "0742756b94",
  "pkg-halfday.title_en": "79471c1975",
  "pkg-halfday.title_id": "79471c1975",
  "settings.bank_account_holder": "bf42d1d720",
  "settings.bank_account_number": "188bafb9a5",
  "settings.bank_name": "c349e688d2",
  "settings.meeting_point_coords": "86e2edbf6f",
  "settings.meeting_point_maps_url": "32ab6a6b60",
  "settings.meeting_point_name": "95bd725ace",
  "settings.qris_note": "7cd63d6849 b28d6a4508",
  "settings.wa_admin_number": "48fcdfee23",
  "veh-hilux-01.name": "f34c5d7877",
  "veh-hilux-01.plate_number": "20902159b2",
  "veh-hilux-01.short_name": "fd7a5e407a",
  "veh-hilux-01.specs": "8566b6bf07",
  "veh-hilux-01.tagline_en": "465c315206",
  "veh-hilux-01.tagline_id": "d775154cbd",
  "veh-jimny-01.name": "d2fbd9591b",
  "veh-jimny-01.plate_number": "71657161a3",
  "veh-jimny-01.short_name": "d4827a4791",
  "veh-jimny-01.specs": "6067541fc0",
  "veh-jimny-01.tagline_en": "6d453bd4f2",
  "veh-jimny-01.tagline_id": "6110c212a3",
};

/** JSON with sorted keys: a database may hand object keys back in another order. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical)}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)}}`;
  }
  return JSON.stringify(v);
}

function untouched(key: string, value: unknown): boolean {
  const print = crypto.createHash("sha1").update(canonical(value)).digest("hex").slice(0, 10);
  return SHIPPED[key]?.split(" ").includes(print) ?? false;
}

function refresh(target: object, source: object, id: string) {
  const to = target as Record<string, unknown>;
  const from = source as Record<string, unknown>;
  for (const field of Object.keys(from)) {
    if (field in to && untouched(`${id}.${field}`, to[field])) to[field] = from[field];
  }
}

export function refreshShippedContent(state: DatabaseState): void {
  const fresh = createInitialSeed();
  for (const list of ["packages", "vehicles", "addons", "field_notes"] as const) {
    for (const item of state[list] ?? []) {
      const source = fresh[list].find((x) => x.id === item.id);
      if (source) refresh(item, source, item.id);
    }
  }
  // Example bank account, WhatsApp number and map pin: a guest must never be sent to those
  if (state.site_settings) refresh(state.site_settings, fresh.site_settings, "settings");
}

/** The owner's confirmed seats (Hilux 4, Jimny 3), 50% deposit and the two-car convoy from their catalogue. */
export function applyOfficialTerms(state: DatabaseState): void {
  const fresh = createInitialSeed();
  for (const v of state.vehicles) {
    const source = fresh.vehicles.find((x) => x.id === v.id);
    if (source) v.capacity = source.capacity;
  }
  if (state.site_settings?.dp_percentage === 30) state.site_settings.dp_percentage = fresh.site_settings.dp_percentage;
  const convoy = state.packages.find((p) => p.id === "pkg-custom" && p.title_id === "Rute Khusus");
  const source = fresh.packages.find((p) => p.id === "pkg-custom");
  if (convoy && source) {
    const { base_price_weekday, base_price_weekend, is_active, sort_order } = convoy;
    Object.assign(convoy, source, { base_price_weekday, base_price_weekend, is_active, sort_order });
  }
  for (const p of state.packages) p.max_pax = maxGuests(p, state.vehicles);
}
