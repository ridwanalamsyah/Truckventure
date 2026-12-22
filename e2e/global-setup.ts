import fs from "node:fs";
import path from "node:path";

/** Every run starts from a fresh seeded database. */
export default function globalSetup() {
  const db = path.join(process.cwd(), ".data", `e2e-db-${process.env.E2E_PORT || 3200}.json`);
  if (fs.existsSync(db)) fs.unlinkSync(db);
}
