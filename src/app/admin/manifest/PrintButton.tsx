"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="tv-btn tv-btn-primary tv-btn-sm">
      <Printer className="h-4 w-4" /> Cetak
    </button>
  );
}
