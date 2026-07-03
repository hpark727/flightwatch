import { describe, expect, it } from "vitest";
import { watchInputSchema } from "@/lib/validation/watch";

describe("watch API validation schema", () => {
  it("accepts a valid create-watch payload", () => {
    const parsed = watchInputSchema.safeParse({
      origin: "nyc",
      destination: "lax",
      earliestDepartureDate: "2026-09-10",
      latestReturnDate: "2026-09-24",
      blockedDates: [],
      minTripDays: 5,
      maxTripDays: 8,
      travelers: 1,
      cabinClass: "ECONOMY",
      maxStops: "ANY",
      departureTimePreference: "ANY",
      preferredAirlines: "",
      checkedBagRequired: false,
      alertType: "NEW_LOW",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.origin).toBe("NYC");
  });

  it("rejects invalid airport formatting and duration ranges", () => {
    const parsed = watchInputSchema.safeParse({
      origin: "NEWYORK",
      destination: "NEWYORK",
      earliestDepartureDate: "2026-09-24",
      latestReturnDate: "2026-09-10",
      minTripDays: 8,
      maxTripDays: 5,
    });
    expect(parsed.success).toBe(false);
  });
});
