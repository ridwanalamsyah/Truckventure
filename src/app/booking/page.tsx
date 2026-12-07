import React from "react";
import { expireOverdueHolds, readDb, publicSettings } from "@/lib/store";
import { BookingWizard } from "@/components/BookingWizard";

export const dynamic = "force-dynamic";

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ pkg?: string; ref?: string }>;
}) {
  await expireOverdueHolds();
  const db = await readDb();
  const params = await searchParams;

  return (
    <BookingWizard
      packages={db.packages.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order)}
      addons={db.addons.filter((a) => a.is_active)}
      vehicles={db.vehicles}
      settings={publicSettings(db.site_settings)}
      initialSlug={params.pkg}
      initialRef={params.ref}
    />
  );
}
