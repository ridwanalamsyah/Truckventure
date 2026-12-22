"use client";

import React, { createContext, useContext } from "react";
import { buildWaLink } from "@/lib/whatsapp";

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

/** Link to the admin's WhatsApp. Renders nothing until a number is filled in at the panel. */
export function WaLink({
  text,
  className,
  children,
}: {
  text: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { wa } = useContact();
  if (!wa) return null;
  return (
    <a href={buildWaLink(wa, text)} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  );
}
