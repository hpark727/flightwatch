import { describe, expect, it } from "vitest";
import { shouldSendAlert, isNewHistoricalLow } from "@/lib/services/alerts";
import { filterEligibleOffers } from "@/lib/services/offer-filter";
import { MockFlightSearchProvider } from "@/lib/flight/mock-provider";

const watch = {
  maxStops: "UP_TO_ONE",
  maxBudgetCents: 50000,
  cabinClass: "ECONOMY",
  checkedBagRequired: true,
  preferredAirlinesJson: ["Delta"],
  departureTimePreference: "MORNING",
} as const;

describe("price comparison and alert logic", () => {
  it("detects a new historical low only below the previous low", () => {
    expect(isNewHistoricalLow(29900, 30000)).toBe(true);
    expect(isNewHistoricalLow(30000, 30000)).toBe(false);
    expect(isNewHistoricalLow(29900, null)).toBe(false);
  });

  it("sends new-low alerts and threshold alerts", () => {
    expect(shouldSendAlert({ alertType: "NEW_LOW", currentBestPriceCents: 25000, previousHistoricalLowestPriceCents: 26000 })).toBe(true);
    expect(shouldSendAlert({ alertType: "DOLLAR_DROP", currentBestPriceCents: 25000, previousSnapshotPriceCents: 30000, alertDollarThresholdCents: 4000 })).toBe(true);
    expect(shouldSendAlert({ alertType: "PERCENT_DROP", currentBestPriceCents: 9000, previousSnapshotPriceCents: 10000, alertPercentThreshold: 15 })).toBe(false);
  });
});

describe("offer filtering", () => {
  it("filters stops, budget, cabin, bags, airline, and departure window", () => {
    const offers = filterEligibleOffers(watch as never, [
      {
        provider: "mock",
        providerOfferId: "ok",
        totalPriceCents: 45000,
        currency: "USD",
        airline: "Delta",
        departureDate: "2026-09-10",
        returnDate: "2026-09-17",
        outboundDepartureTime: "2026-09-10T08:00:00",
        numberOfStops: 1,
        cabinClass: "ECONOMY",
        hasCheckedBag: true,
      },
      {
        provider: "mock",
        providerOfferId: "bad",
        totalPriceCents: 65000,
        currency: "USD",
        airline: "United",
        departureDate: "2026-09-10",
        returnDate: "2026-09-17",
        outboundDepartureTime: "2026-09-10T20:00:00",
        numberOfStops: 2,
        cabinClass: "ECONOMY",
        hasCheckedBag: false,
      },
    ]);
    expect(offers).toHaveLength(1);
    expect(offers[0].providerOfferId).toBe("ok");
  });
});

describe("mock provider", () => {
  it("is deterministic within a simulated day", async () => {
    const provider = new MockFlightSearchProvider();
    const input = {
      origin: "NYC",
      destination: "LAX",
      departureDate: "2026-09-10",
      returnDate: "2026-09-17",
      travelers: 1,
      cabinClass: "ECONOMY" as const,
      checkedBagRequired: false,
    };
    await expect(provider.searchOffers(input)).resolves.toEqual(await provider.searchOffers(input));
  });
});
