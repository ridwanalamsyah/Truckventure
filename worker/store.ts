import { DurableObject } from "cloudflare:workers";

/** SQLite rows are capped at 2 MB, so long values are kept in pieces. */
const TEXT_PIECE = 500_000;
const BYTE_PIECE = 1_000_000;

/**
 * The site's database: one object with its own SQLite storage. It holds the whole state as JSON
 * plus the transfer receipts. Requests to it run one at a time, and `save` only succeeds on the
 * version the caller read, so two bookings can never both take the same slot.
 */
export class TruckventureStore extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS meta (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS state (piece INTEGER PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS hits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS proofs (name TEXT NOT NULL, piece INTEGER NOT NULL, mime TEXT NOT NULL, data BLOB NOT NULL, PRIMARY KEY (name, piece));
    `);
  }

  private version(): number {
    const row = this.ctx.storage.sql.exec<{ version: number }>("SELECT version FROM meta WHERE id = 1").toArray()[0];
    return row?.version ?? 0;
  }

  load(): { json: string | null; version: number } {
    const version = this.version();
    if (version === 0) return { json: null, version };
    const pieces = this.ctx.storage.sql.exec<{ data: string }>("SELECT data FROM state ORDER BY piece").toArray();
    return { json: pieces.map((p) => p.data).join(""), version };
  }

  save(json: string, version: number): boolean {
    return this.ctx.storage.transactionSync(() => {
      if (this.version() !== version) return false;
      const sql = this.ctx.storage.sql;
      sql.exec("DELETE FROM state");
      for (let i = 0; i * TEXT_PIECE < json.length; i++) {
        sql.exec("INSERT INTO state (piece, data) VALUES (?, ?)", i, json.slice(i * TEXT_PIECE, (i + 1) * TEXT_PIECE));
      }
      sql.exec("INSERT INTO meta (id, version) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET version = excluded.version", version + 1);
      return true;
    });
  }

  /** Counts one attempt; returns how many there were in this window and when it ends. */
  hit(key: string, windowMs: number): { count: number; resetAt: number } {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    sql.exec("DELETE FROM hits WHERE reset_at <= ?", now);
    return sql
      .exec<{ count: number; resetAt: number }>(
        "INSERT INTO hits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET count = count + 1 RETURNING count, reset_at AS resetAt",
        key,
        now + windowMs
      )
      .one();
  }

  clearHits(key: string): void {
    this.ctx.storage.sql.exec("DELETE FROM hits WHERE key = ?", key);
  }

  putProof(name: string, mime: string, data: ArrayBuffer): void {
    this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      sql.exec("DELETE FROM proofs WHERE name = ?", name);
      for (let i = 0; i * BYTE_PIECE < data.byteLength; i++) {
        sql.exec("INSERT INTO proofs (name, piece, mime, data) VALUES (?, ?, ?, ?)", name, i, mime, data.slice(i * BYTE_PIECE, (i + 1) * BYTE_PIECE));
      }
    });
  }

  getProof(name: string): { mime: string; data: ArrayBuffer } | null {
    const rows = this.ctx.storage.sql.exec<{ mime: string; data: ArrayBuffer }>("SELECT mime, data FROM proofs WHERE name = ? ORDER BY piece", name).toArray();
    if (!rows.length) return null;
    const out = new Uint8Array(rows.reduce((n, r) => n + r.data.byteLength, 0));
    let at = 0;
    for (const r of rows) {
      out.set(new Uint8Array(r.data), at);
      at += r.data.byteLength;
    }
    return { mime: rows[0].mime, data: out.buffer };
  }
}
