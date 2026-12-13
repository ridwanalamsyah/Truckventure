"use client";

import React, { createContext, useContext } from "react";

export interface PublicContact {
  /** WhatsApp number in international form without +, e.g. 6281234567890 */
  wa: string;
  meetingPoint: string;
  mapsUrl: string;
}

const ContactContext = createContext<PublicContact>({ wa: "", meetingPoint: "", mapsUrl: "" });

/** The admin-editable contact details (Panel → CMS), available to every public page. */
export function ContactProvider({ value, children }: { value: PublicContact; children: React.ReactNode }) {
  return <ContactContext.Provider value={value}>{children}</ContactContext.Provider>;
}

export function useContact(): PublicContact {
  return useContext(ContactContext);
}

/** 6281234567890 → +62 812 3456 7890 */
export function formatWa(wa: string): string {
  const d = wa.replace(/\D/g, "");
  if (!d.startsWith("62") || d.length < 10) return d ? `+${d}` : "";
  const rest = d.slice(2);
  return `+62 ${rest.slice(0, 3)} ${rest.slice(3, 7)} ${rest.slice(7)}`.trim();
}
