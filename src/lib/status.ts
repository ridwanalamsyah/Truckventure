import type { BookingStatus } from "./types";

export type Tone = "ok" | "warn" | "bad" | "ink" | undefined;

export function statusTone(status: BookingStatus): Tone {
  switch (status) {
    case "paid":
    case "completed":
      return "ok";
    case "dp_confirmed":
      return "ink";
    case "pending_payment":
    case "waiting_verification":
      return "warn";
    case "cancelled":
    case "expired":
      return "bad";
    default:
      return undefined;
  }
}
