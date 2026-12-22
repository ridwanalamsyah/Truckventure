import type { Booking, Package, Vehicle } from "./types";

/** Largest group a trip can take: six in the two-car convoy, otherwise whatever the biggest car seats. */
export function maxGuests(pkg: Pick<Package, "all_vehicles">, vehicles: Pick<Vehicle, "capacity">[]): number {
  const seats = vehicles.map((v) => v.capacity);
  return pkg.all_vehicles ? Math.min(6, seats.reduce((a, b) => a + b, 0)) : Math.max(1, ...seats);
}

/** The cars of a convoy as one entry, so tickets, messages and lists can name them together. */
export function convoyOf(vehicles: Vehicle[]): Vehicle {
  return {
    ...vehicles[0],
    name: vehicles.map((v) => v.name).join(" + "),
    short_name: vehicles.map((v) => v.short_name).join(" + "),
    plate_number: vehicles.map((v) => v.plate_number).filter(Boolean).join(" + "),
    capacity: maxGuests({ all_vehicles: true }, vehicles),
  };
}

/** The car of a booking, or the whole convoy when it takes them all. */
export function tripVehicle(booking: Pick<Booking, "vehicle_id" | "all_vehicles">, vehicles: Vehicle[]): Vehicle | undefined {
  return booking.all_vehicles && vehicles.length ? convoyOf(vehicles) : vehicles.find((v) => v.id === booking.vehicle_id);
}
