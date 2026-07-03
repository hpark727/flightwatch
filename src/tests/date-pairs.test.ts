import { describe, expect, it } from "vitest";
import { generateDatePairs, parseDateOnly } from "@/lib/flight/date-pairs";

const d = parseDateOnly;

describe("generateDatePairs", () => {
  it("generates standard contiguous availability", () => {
    const pairs = generateDatePairs({
      earliestDepartureDate: d("2026-09-10"),
      latestReturnDate: d("2026-09-14"),
      minTripDays: 2,
      maxTripDays: 3,
    });
    expect(pairs.map((pair) => pair.tripLengthDays)).toEqual([2, 3, 2, 3, 2]);
  });

  it("honors minimum and maximum trip edges", () => {
    const pairs = generateDatePairs({
      earliestDepartureDate: d("2026-01-01"),
      latestReturnDate: d("2026-01-04"),
      minTripDays: 3,
      maxTripDays: 3,
    });
    expect(pairs).toHaveLength(1);
    expect(pairs[0].returnDate.toISOString().slice(0, 10)).toBe("2026-01-04");
  });

  it("excludes blocked dates at departure", () => {
    const pairs = generateDatePairs({
      earliestDepartureDate: d("2026-01-01"),
      latestReturnDate: d("2026-01-04"),
      minTripDays: 2,
      maxTripDays: 2,
      blockedDates: [d("2026-01-01")],
    });
    expect(pairs.some((pair) => pair.departureDate.toISOString().startsWith("2026-01-01"))).toBe(false);
  });

  it("excludes blocked dates at return", () => {
    const pairs = generateDatePairs({
      earliestDepartureDate: d("2026-01-01"),
      latestReturnDate: d("2026-01-04"),
      minTripDays: 2,
      maxTripDays: 2,
      blockedDates: [d("2026-01-03")],
    });
    expect(pairs.some((pair) => pair.returnDate.toISOString().startsWith("2026-01-03"))).toBe(false);
  });

  it("excludes blocked dates in the middle of a trip", () => {
    const pairs = generateDatePairs({
      earliestDepartureDate: d("2026-01-01"),
      latestReturnDate: d("2026-01-05"),
      minTripDays: 4,
      maxTripDays: 4,
      blockedDates: [d("2026-01-03")],
    });
    expect(pairs).toHaveLength(0);
  });

  it("returns no pairs when the window is too small", () => {
    const pairs = generateDatePairs({
      earliestDepartureDate: d("2026-01-01"),
      latestReturnDate: d("2026-01-02"),
      minTripDays: 3,
      maxTripDays: 4,
    });
    expect(pairs).toEqual([]);
  });

  it("can return one valid date pair only", () => {
    const pairs = generateDatePairs({
      earliestDepartureDate: d("2026-01-01"),
      latestReturnDate: d("2026-01-03"),
      minTripDays: 2,
      maxTripDays: 2,
    });
    expect(pairs).toHaveLength(1);
  });
});
