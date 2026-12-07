import React from "react";
import { expireOverdueHolds, readDb } from "@/lib/store";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await expireOverdueHolds();
  const db = readDb();
  const packages = db.packages.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const approvedReviews = db.reviews.filter((r) => r.status === "approved").slice(0, 6);

  return <HomeClient packages={packages} vehicles={db.vehicles} reviews={approvedReviews} />;
}
