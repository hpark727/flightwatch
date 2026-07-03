export type ParsedTravelRequest = {
  origin?: string;
  destination?: string;
  earliestDepartureDate?: string;
  latestReturnDate?: string;
  minTripDays?: number;
  maxTripDays?: number;
};

export async function parseNaturalLanguageTravelRequest(): Promise<ParsedTravelRequest> {
  throw new Error("Natural-language travel parsing is coming soon.");
}
