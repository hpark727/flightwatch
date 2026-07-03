import type { CabinClass } from "@/generated/prisma/enums";

export type FlightSearchInput = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travelers: number;
  cabinClass: CabinClass;
  maxStops?: number | null;
  checkedBagRequired?: boolean;
};

export type NormalizedFlightOffer = {
  provider: string;
  providerOfferId: string;
  totalPriceCents: number;
  currency: string;
  airline: string;
  flightNumber?: string;
  departureDate: string;
  returnDate: string;
  outboundDepartureTime?: string;
  outboundArrivalTime?: string;
  returnDepartureTime?: string;
  returnArrivalTime?: string;
  outboundDurationMinutes?: number;
  returnDurationMinutes?: number;
  numberOfStops: number;
  layoverMinutes?: number;
  cabinClass: CabinClass;
  hasCheckedBag?: boolean;
  rawOfferJson?: unknown;
};

export interface FlightSearchProvider {
  searchOffers(input: FlightSearchInput): Promise<NormalizedFlightOffer[]>;
}
