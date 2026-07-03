import type { DepartureTimePreference, FlightWatch, MaxStops } from "@/generated/prisma/client";
import type { NormalizedFlightOffer } from "@/lib/flight/types";
import { parseJsonArray } from "@/lib/utils";

function maxStopsValue(maxStops: MaxStops) {
  return maxStops === "NONSTOP" ? 0 : maxStops === "UP_TO_ONE" ? 1 : null;
}

function matchesDeparturePreference(iso: string | undefined, preference: DepartureTimePreference) {
  if (preference === "ANY" || !iso) return true;
  const hour = new Date(iso).getHours();
  if (preference === "MORNING") return hour >= 5 && hour < 12;
  if (preference === "AFTERNOON") return hour >= 12 && hour < 17;
  return hour >= 17 && hour < 23;
}

export function filterEligibleOffers(watch: FlightWatch, offers: NormalizedFlightOffer[]) {
  const preferredAirlines = parseJsonArray(watch.preferredAirlinesJson).map((airline) => airline.toLowerCase());
  const allowedStops = maxStopsValue(watch.maxStops);

  return offers.filter((offer) => {
    if (allowedStops != null && offer.numberOfStops > allowedStops) return false;
    if (watch.maxBudgetCents != null && offer.totalPriceCents > watch.maxBudgetCents) return false;
    if (offer.cabinClass !== watch.cabinClass) return false;
    if (watch.checkedBagRequired && !offer.hasCheckedBag) return false;
    if (preferredAirlines.length && !preferredAirlines.includes(offer.airline.toLowerCase())) return false;
    if (!matchesDeparturePreference(offer.outboundDepartureTime, watch.departureTimePreference)) return false;
    return true;
  });
}
