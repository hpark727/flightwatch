import { MockFlightSearchProvider } from "@/lib/flight/mock-provider";
import type { FlightSearchProvider } from "@/lib/flight/types";

export function getFlightProvider(): FlightSearchProvider {
  if (process.env.FLIGHT_PROVIDER === "amadeus" && process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET) {
    // Adapter hook: implement Amadeus auth/search here without touching scan workflow callers.
    return new MockFlightSearchProvider();
  }

  return new MockFlightSearchProvider();
}
