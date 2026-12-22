import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { DatabaseState } from "./types";

/**
 * Where the app's state lives.
 *
 * - On Cloudflare: a Durable Object with SQLite storage (worker/store.ts). Every write is a
 *   compare-and-swap on `version`, so two requests can never both book the same slot: the
 *   loser re-reads and re-checks. Receipts are stored in the same object.
 * - With SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY and no Durable Object: one JSONB row in
 *   `public.app_state`. This is where the live data came from: an empty Durable Object copies
 *   it over once, and Supabase is not written to after that.
 * - Otherwise a JSON file (.data/ locally).
 */

export interface Snapshot {
  state: DatabaseState | null;
  version: number;
}

export interface Backend {
  kind: "cloudflare" | "supabase" | "file";
  load(): Promise<Snapshot>;
  /** Writes if the stored version is still `version`. Returns false on a conflict. */
  save(state: DatabaseState, version: number): Promise<boolean>;
}

function supabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return url && key ? { url, key } : null;
}

/** The methods of TruckventureStore, called over RPC. */
interface StoreStub {
  load(): Promise<{ json: string | null; version: number }>;
  save(json: string, version: number): Promise<boolean>;
  hit(key: string, windowMs: number): Promise<{ count: number; resetAt: number }>;
  clearHits(key: string): Promise<void>;
  putProof(name: string, mime: string, data: ArrayBuffer): Promise<void>;
  getProof(name: string): Promise<{ mime: string; data: ArrayBuffer } | null>;
}

export function cloudflareStore(): StoreStub | null {
  if (process.env.EPHEMERAL_DISK !== "1") return null;
  try {
    const env = getCloudflareContext().env as { TV_STORE?: { idFromName(n: string): unknown; get(id: unknown, o?: unknown): StoreStub } };
    // The hint places the object near Indonesia when it is first created
    return env.TV_STORE ? env.TV_STORE.get(env.TV_STORE.idFromName("main"), { locationHint: "apac" }) : null;
  } catch {
    return null;
  }
}

export function remoteStorageEnabled(): boolean {
  return cloudflareStore() !== null || supabaseEnv() !== null;
}

/**
 * True on a host whose disk is thrown away and with no database set up: a booking would look
 * saved and then vanish, after the guest has paid. Public forms refuse instead.
 */
export function storageMissing(): boolean {
  return process.env.EPHEMERAL_DISK === "1" && !remoteStorageEnabled();
}

export function storageMissingResponse(): Response {
  console.error("No TV_STORE binding and no Supabase keys: guest form refused.");
  return Response.json({ error: "Form ini sedang tidak bisa dipakai. Hubungi kami lewat WhatsApp ya." }, { status: 503 });
}

function headers(key: string, extra: Record<string, string> = {}) {
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...extra };
}

const supabaseBackend = (url: string, key: string): Backend => ({
  kind: "supabase",
  async load() {
    const res = await fetch(`${url}/rest/v1/app_state?id=eq.1&select=state,version`, {
      headers: headers(key),
      cache: "no-store",
    });
    if (!res.ok) {
      const hint =
        res.status === 404
          ? " Tabel app_state belum ada: jalankan supabase/migrations/0004_app_state.sql di SQL Editor Supabase."
          : res.status === 401 || res.status === 403
            ? " Periksa SUPABASE_SERVICE_ROLE_KEY (pakai key service_role, bukan anon)."
            : "";
      throw new Error(`Database tidak bisa dibaca (${res.status}).${hint}`);
    }
    const rows = (await res.json()) as { state: DatabaseState; version: number }[];
    return rows[0] ? { state: rows[0].state, version: rows[0].version } : { state: null, version: 0 };
  },
  async save(state, version) {
    const body = JSON.stringify({ state, version: version + 1, updated_at: new Date().toISOString() });
    if (version === 0) {
      // First write: insert the row, or lose the race to whoever inserted it first
      const res = await fetch(`${url}/rest/v1/app_state?on_conflict=id`, {
        method: "POST",
        headers: headers(key, { Prefer: "resolution=ignore-duplicates,return=representation" }),
        body: JSON.stringify({ id: 1, ...JSON.parse(body) }),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Database tidak bisa ditulis (${res.status}).`);
      return ((await res.json()) as unknown[]).length === 1;
    }
    const res = await fetch(`${url}/rest/v1/app_state?id=eq.1&version=eq.${version}`, {
      method: "PATCH",
      headers: headers(key, { Prefer: "return=representation" }),
      body,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Database tidak bisa ditulis (${res.status}).`);
    return ((await res.json()) as unknown[]).length === 1;
  },
});

/** Copies the receipts that a Supabase snapshot points at. One that fails stays readable there. */
async function copyProofs(store: StoreStub, url: string, key: string, state: DatabaseState) {
  const names = new Set([...JSON.stringify(state).matchAll(/"storage:([\w.-]+)"/g)].map((m) => m[1]));
  for (const name of names) {
    try {
      const res = await fetch(`${url}/storage/v1/object/${PROOF_BUCKET}/${name}`, { headers: headers(key), cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      await store.putProof(name, res.headers.get("content-type") || "application/octet-stream", await res.arrayBuffer());
    } catch (err) {
      console.error(`Receipt ${name} was not copied from Supabase.`, err);
    }
  }
}

const cloudflareBackend = (store: StoreStub): Backend => ({
  kind: "cloudflare",
  async load() {
    let snap = await store.load();
    const old = supabaseEnv();
    if (snap.json === null && old) {
      // First run after the move. If Supabase cannot be read this throws, on purpose: starting
      // over with demo data would hide every real booking.
      const { state } = await supabaseBackend(old.url, old.key).load();
      if (state) {
        await copyProofs(store, old.url, old.key, state);
        await store.save(JSON.stringify(state), 0);
        console.log(`Moved the database from Supabase: ${state.bookings.length} bookings.`);
        snap = await store.load();
      }
    }
    return { state: snap.json === null ? null : (JSON.parse(snap.json) as DatabaseState), version: snap.version };
  },
  save: (state, version) => store.save(JSON.stringify(state), version),
});

function filePath(): string {
  if (process.env.TRUCKVENTURE_DB_PATH) return process.env.TRUCKVENTURE_DB_PATH;
  if (process.env.EPHEMERAL_DISK === "1") return path.join(os.tmpdir(), "truckventure-db.json");
  return path.join(process.cwd(), ".data", "truckventure-db.json");
}

const fileBackend: Backend = {
  kind: "file",
  async load() {
    const p = filePath();
    if (!fs.existsSync(p)) return { state: null, version: 0 };
    return { state: JSON.parse(fs.readFileSync(p, "utf-8")) as DatabaseState, version: 1 };
  },
  async save(state) {
    // A single process holds the in-memory lock, so a file write never conflicts
    const p = filePath();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(state, null, 2), "utf-8");
    return true;
  },
};

export function backend(): Backend {
  const store = cloudflareStore();
  if (store) return cloudflareBackend(store);
  const env = supabaseEnv();
  return env ? supabaseBackend(env.url, env.key) : fileBackend;
}

/* ---------- Payment proofs (always private) ---------- */

export const PROOF_BUCKET = "payment-proofs";
export const STORAGE_PREFIX = "storage:";

/** Uploads a receipt and returns a `storage:<path>` reference, or null when there is only a local disk. */
export async function uploadProof(name: string, data: Buffer, mime: string): Promise<string | null> {
  const store = cloudflareStore();
  if (store) {
    await store.putProof(name, mime, new Uint8Array(data).buffer);
    return `${STORAGE_PREFIX}${name}`;
  }
  const env = supabaseEnv();
  if (!env) return null;
  const res = await fetch(`${env.url}/storage/v1/object/${PROOF_BUCKET}/${name}`, {
    method: "POST",
    headers: { apikey: env.key, Authorization: `Bearer ${env.key}`, "Content-Type": mime, "x-upsert": "false" },
    body: new Uint8Array(data),
  });
  if (!res.ok) throw new Error("Bukti transfer gagal disimpan. Coba lagi.");
  return `${STORAGE_PREFIX}${name}`;
}

export const LOCAL_PREFIX = "local:";

/** Without Supabase: keeps a receipt on disk beside the database file, never under public/. */
export function saveLocalProof(name: string, data: Buffer): string {
  const dir = path.join(path.dirname(filePath()), "proofs");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), data);
  return `${LOCAL_PREFIX}${name}`;
}

/** Reads a receipt saved by saveLocalProof, or null. */
export function readLocalProof(ref: string): Buffer | null {
  if (!ref.startsWith(LOCAL_PREFIX)) return null;
  const name = ref.slice(LOCAL_PREFIX.length);
  if (!/^[\w-]+\.[a-z]+$/.test(name)) return null;
  const p = path.join(path.dirname(filePath()), "proofs", name);
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}

/** A receipt kept on Cloudflare, or null. */
export async function readStoredProof(ref: string): Promise<{ mime: string; data: ArrayBuffer } | null> {
  if (!ref.startsWith(STORAGE_PREFIX)) return null;
  return (await cloudflareStore()?.getProof(ref.slice(STORAGE_PREFIX.length))) ?? null;
}

/** Short-lived link so staff can open a private receipt. */
export async function signedProofUrl(ref: string): Promise<string | null> {
  const env = supabaseEnv();
  if (!env || !ref.startsWith(STORAGE_PREFIX)) return null;
  const name = ref.slice(STORAGE_PREFIX.length);
  if (!/^[\w.-]+$/.test(name)) return null;
  const res = await fetch(`${env.url}/storage/v1/object/sign/${PROOF_BUCKET}/${name}`, {
    method: "POST",
    headers: headers(env.key),
    body: JSON.stringify({ expiresIn: 300 }),
  });
  if (!res.ok) return null;
  const { signedURL } = (await res.json()) as { signedURL?: string };
  return signedURL ? `${env.url}/storage/v1${signedURL}` : null;
}
