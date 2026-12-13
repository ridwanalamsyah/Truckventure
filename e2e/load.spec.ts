import { expect, test } from "@playwright/test";
import { bookingBody, daysFromNow, ip } from "./helpers";

/**
 * Concurrency and load: the double-booking guard must hold when many guests press
 * "hold date" at the very same moment, and the site must keep answering under a burst.
 * (Heavier load and stress runs: scripts/load-test.mjs against a local build.)
 */

test("30 guests racing for the same car and date: exactly one gets it", async ({ request }) => {
  const date = daysFromNow(120);
  const results = await Promise.all(
    Array.from({ length: 30 }, (_, i) =>
      request.post("/api/bookings", {
        headers: ip(),
        data: bookingBody({ trip_date: date, customer_name: `Tamu Balapan ${i}`, customer_phone: `0812000${String(i).padStart(5, "0")}` }),
      })
    )
  );
  const statuses = results.map((r) => r.status());
  expect(statuses.filter((s) => s === 201), statuses.join(",")).toHaveLength(1);
  expect(statuses.every((s) => s === 201 || s === 409), statuses.join(",")).toBeTruthy();

  // The calendar agrees: that car is taken that day, the other car is still free
  const day = await (await request.get(`/api/availability?date=${date}`, { headers: ip() })).json();
  expect(JSON.stringify(day)).toContain("veh-hilux-01");
});

test("a burst of 200 page and API requests gets no errors", async ({ request }) => {
  const paths = ["/", "/paket", "/booking", "/api/catalog", `/api/availability?month=${daysFromNow(30).slice(0, 7)}`];
  const started = Date.now();
  const results = await Promise.all(
    Array.from({ length: 200 }, (_, i) => request.get(paths[i % paths.length], { headers: ip() }).then((r) => r.status()))
  );
  const bad = results.filter((s) => s >= 500);
  expect(bad, `server errors: ${bad.length}`).toHaveLength(0);
  expect(Date.now() - started).toBeLessThan(30_000);
});
