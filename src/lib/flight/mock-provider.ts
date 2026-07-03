import { addMinutes, differenceInCalendarDays, format, getDay, parseISO } from "date-fns";
import type { CabinClass } from "@/generated/prisma/enums";
import type { FlightSearchInput, FlightSearchProvider, NormalizedFlightOffer } from "@/lib/flight/types";
import { getSimulationDayKey } from "@/lib/flight/simulation";

const airlines = ["Delta", "JetBlue", "United", "American", "Alaska", "ANA", "Japan Airlines"];

function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function cabinMultiplier(cabinClass: CabinClass) {
  return {
    ECONOMY: 1,
    PREMIUM_ECONOMY: 1.45,
    BUSINESS: 2.8,
    FIRST: 4.2,
  }[cabinClass];
}

function routeBase(origin: string, destination: string) {
  const route = `${origin}-${destination}`;
  if (/TYO|HND|NRT/.test(route)) return 94000;
  if (/LAX|SFO|SEA/.test(route)) return 32000;
  if (/MIA|FLL|MCO/.test(route)) return 18000;
  return 26000;
}

function dateExpense(date: Date) {
  const day = getDay(date);
  const weekend = day === 0 || day === 5 || day === 6 ? 1.16 : 1;
  const monthDay = format(date, "MM-dd");
  const holiday = ["07-03", "07-04", "11-25", "11-26", "12-22", "12-23", "12-24"].includes(monthDay) ? 1.35 : 1;
  const peak = date.getMonth() === 5 || date.getMonth() === 6 || date.getMonth() === 11 ? 1.12 : 1;
  return weekend * holiday * peak;
}

export class MockFlightSearchProvider implements FlightSearchProvider {
  async searchOffers(input: FlightSearchInput): Promise<NormalizedFlightOffer[]> {
    const simDay = getSimulationDayKey();
    const seed = hash(`${input.origin}:${input.destination}:${input.departureDate}:${input.returnDate}:${simDay}`);
    const depart = parseISO(input.departureDate);
    const ret = parseISO(input.returnDate);
    const tripLength = differenceInCalendarDays(ret, depart);
    const daysUntilDeparture = differenceInCalendarDays(depart, parseISO(simDay));
    const naturalCheapness = 0.82 + (hash(`${input.departureDate}:${input.returnDate}`) % 46) / 100;
    const bookingWindow = daysUntilDeparture < 14 ? 1.2 : daysUntilDeparture > 80 ? 1.08 : 1;
    const dayIndex = Math.floor(parseISO(simDay).getTime() / 86_400_000);
    const marketWave = 1 + Math.sin((dayIndex + (seed % 17)) / 2.7) * 0.09;
    const promoDip = (dayIndex + seed) % 9 === 0 ? 0.74 : 1;
    const scarcity = tripLength < 4 ? 1.08 : tripLength > 11 ? 1.12 : 1;
    const base = routeBase(input.origin, input.destination) * cabinMultiplier(input.cabinClass);
    const offerCount = 2 + (seed % 3);

    return Array.from({ length: offerCount }, (_, index) => {
      const offerSeed = hash(`${seed}:${index}`);
      const numberOfStops = offerSeed % 6 === 0 ? 2 : offerSeed % 3 === 0 ? 1 : 0;
      const airline = airlines[offerSeed % airlines.length];
      const departureHour = [6, 8, 11, 14, 17, 20][offerSeed % 6];
      const returnHour = [7, 10, 13, 16, 19, 21][(offerSeed >> 3) % 6];
      const outDuration = 170 + (routeBase(input.origin, input.destination) > 70000 ? 540 : 90) + numberOfStops * 95 + (offerSeed % 50);
      const backDuration = outDuration + ((offerSeed >> 5) % 35);
      const stopDiscount = numberOfStops === 0 ? 1.08 : numberOfStops === 1 ? 0.96 : 0.88;
      const bagFee = offerSeed % 4 === 0 ? 4500 : 0;
      const travelerTotal =
        base *
        input.travelers *
        naturalCheapness *
        bookingWindow *
        dateExpense(depart) *
        dateExpense(ret) *
        marketWave *
        promoDip *
        scarcity *
        stopDiscount *
        (0.92 + index * 0.075);
      const totalPriceCents = Math.round((travelerTotal + bagFee) / 100) * 100;
      const outboundDepartureTime = addMinutes(depart, departureHour * 60 + (offerSeed % 4) * 10);
      const returnDepartureTime = addMinutes(ret, returnHour * 60 + (offerSeed % 5) * 10);

      return {
        provider: "mock",
        providerOfferId: `mock_${hash(`${input.origin}${input.destination}${input.departureDate}${input.returnDate}${simDay}${index}`)}`,
        totalPriceCents,
        currency: "USD",
        airline,
        flightNumber: `${airline.slice(0, 2).toUpperCase()}${100 + (offerSeed % 800)}`,
        departureDate: input.departureDate,
        returnDate: input.returnDate,
        outboundDepartureTime: outboundDepartureTime.toISOString(),
        outboundArrivalTime: addMinutes(outboundDepartureTime, outDuration).toISOString(),
        returnDepartureTime: returnDepartureTime.toISOString(),
        returnArrivalTime: addMinutes(returnDepartureTime, backDuration).toISOString(),
        outboundDurationMinutes: outDuration,
        returnDurationMinutes: backDuration,
        numberOfStops,
        layoverMinutes: numberOfStops ? 55 + (offerSeed % 125) : undefined,
        cabinClass: input.cabinClass,
        hasCheckedBag: input.checkedBagRequired || bagFee === 0 || offerSeed % 2 === 0,
        rawOfferJson: { seed: offerSeed, simulationDay: simDay },
      };
    });
  }
}
