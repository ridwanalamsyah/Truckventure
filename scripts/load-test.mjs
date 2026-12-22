#!/usr/bin/env node
/**
 * Load + stress test. Run against a LOCAL production build, never the live site:
 *   npm run build && npx next start -p 3300
 *   node scripts/load-test.mjs http://localhost:3300
 * Steps the number of simultaneous visitors up until responses slow down or fail,
 * and prints where that happens.
 */
import autocannon from "autocannon";

const base = (process.argv[2] || "http://localhost:3300").replace(/\/$/, "");
if (/vercel\.app|workers\.dev|truckventure\.(id|com)/.test(base) && !process.env.I_KNOW_THIS_IS_LIVE) {
  console.error("Refusing to load-test the live site. Point this at a local build.");
  process.exit(1);
}

const month = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 7);
const targets = [
  { name: "home page", path: "/" },
  { name: "booking page", path: "/booking" },
  { name: "availability API", path: `/api/availability?month=${month}` },
];
const steps = [10, 50, 100, 200, 400];

const run = (url, connections) =>
  new Promise((resolve, reject) =>
    autocannon({ url, connections, duration: 10, headers: { "x-real-ip": "10.9.9.9" } }, (err, r) => (err ? reject(err) : resolve(r)))
  );

for (const t of targets) {
  console.log(`\n${t.name}  (${t.path})`);
  console.log("visitors  req/s   p50 ms  p99 ms  errors");
  for (const c of steps) {
    const r = await run(base + t.path, c);
    const failed = r.errors + r.timeouts + r.non2xx;
    console.log(
      `${String(c).padStart(8)}  ${String(Math.round(r.requests.average)).padStart(5)}  ${String(r.latency.p50).padStart(7)}  ${String(r.latency.p99).padStart(6)}  ${failed}`
    );
    if (failed > 0 || r.latency.p99 > 5000) {
      console.log(`  → limit reached at about ${c} simultaneous visitors on one server`);
      break;
    }
  }
}
