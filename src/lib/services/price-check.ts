import { formatISO } from "date-fns";
import type { FlightOffer } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getFlightProvider } from "@/lib/flight/provider";
import { getSimulationDate } from "@/lib/flight/simulation";
import { dateOnlyKey } from "@/lib/flight/date-pairs";
import { filterEligibleOffers } from "@/lib/services/offer-filter";
import { shouldSendAlert } from "@/lib/services/alerts";
import { explainBestOption } from "@/lib/services/explanations";
import { regenerateDatePairsForWatch } from "@/lib/services/date-pair-repository";
import { formatMoney } from "@/lib/utils";

export type PriceCheckResult = {
  watchId: string;
  offersObserved: number;
  qualifyingOffers: number;
  bestPriceCents?: number | null;
  isNewHistoricalLow: boolean;
  alertCreated: boolean;
  message: string;
};

function percentChange(current?: number | null, previous?: number | null) {
  if (current == null || previous == null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export async function runPriceCheckForWatch(watchId: string): Promise<PriceCheckResult> {
  let watch = await prisma.flightWatch.findUnique({
    where: { id: watchId },
    include: { datePairs: { where: { isValid: true }, orderBy: [{ departureDate: "asc" }, { returnDate: "asc" }] } },
  });
  if (!watch || !watch.isActive) throw new Error("Active flight watch not found.");

  if (!watch.datePairs.length) {
    await regenerateDatePairsForWatch(watch.id);
    watch = await prisma.flightWatch.findUniqueOrThrow({
      where: { id: watchId },
      include: { datePairs: { where: { isValid: true }, orderBy: [{ departureDate: "asc" }, { returnDate: "asc" }] } },
    });
  }

  const provider = getFlightProvider();
  const observedAt = getSimulationDate();
  const createdOffers: FlightOffer[] = [];
  const qualifyingOfferIds = new Set<string>();

  for (const pair of watch.datePairs) {
    const offers = await provider.searchOffers({
      origin: watch.origin,
      destination: watch.destination,
      departureDate: dateOnlyKey(pair.departureDate),
      returnDate: dateOnlyKey(pair.returnDate),
      travelers: watch.travelers,
      cabinClass: watch.cabinClass,
      maxStops: watch.maxStops === "NONSTOP" ? 0 : watch.maxStops === "UP_TO_ONE" ? 1 : null,
      checkedBagRequired: watch.checkedBagRequired,
    });
    const eligible = filterEligibleOffers(watch, offers);
    const saved = await Promise.all(
      offers.map((offer) =>
        prisma.flightOffer.create({
          data: {
            flightWatchId: watch.id,
            datePairId: pair.id,
            provider: offer.provider,
            providerOfferId: offer.providerOfferId,
            totalPriceCents: offer.totalPriceCents,
            currency: offer.currency,
            airline: offer.airline,
            flightNumber: offer.flightNumber,
            cabinClass: offer.cabinClass,
            outboundDepartureTime: offer.outboundDepartureTime ? new Date(offer.outboundDepartureTime) : null,
            outboundArrivalTime: offer.outboundArrivalTime ? new Date(offer.outboundArrivalTime) : null,
            returnDepartureTime: offer.returnDepartureTime ? new Date(offer.returnDepartureTime) : null,
            returnArrivalTime: offer.returnArrivalTime ? new Date(offer.returnArrivalTime) : null,
            outboundDurationMinutes: offer.outboundDurationMinutes,
            returnDurationMinutes: offer.returnDurationMinutes,
            numberOfStops: offer.numberOfStops,
            layoverMinutes: offer.layoverMinutes,
            hasCheckedBag: offer.hasCheckedBag,
            rawOfferJson: offer.rawOfferJson ?? {},
            observedAt,
          },
        }),
      ),
    );
    saved.forEach((offer, index) => {
      createdOffers.push(offer);
      if (eligible.some((candidate) => candidate.providerOfferId === offers[index].providerOfferId)) qualifyingOfferIds.add(offer.id);
    });
  }

  const eligibleOffers = createdOffers.filter((offer) => qualifyingOfferIds.has(offer.id));
  const bestOffer = eligibleOffers.sort((a, b) => a.totalPriceCents - b.totalPriceCents)[0] ?? null;
  const previousSnapshot = await prisma.dailyPriceSnapshot.findFirst({
    where: { flightWatchId: watch.id },
    orderBy: { checkedAt: "desc" },
  });
  const previousHistoricalLowestPriceCents = watch.historicalLowestPriceCents;
  const isNewLow =
    bestOffer?.totalPriceCents != null &&
    previousHistoricalLowestPriceCents != null &&
    bestOffer.totalPriceCents < previousHistoricalLowestPriceCents;
  const firstObservedLow = bestOffer?.totalPriceCents != null && previousHistoricalLowestPriceCents == null;
  const priceChange = bestOffer?.totalPriceCents != null && previousSnapshot?.bestPriceCents != null
    ? bestOffer.totalPriceCents - previousSnapshot.bestPriceCents
    : null;

  const snapshot = await prisma.dailyPriceSnapshot.create({
    data: {
      flightWatchId: watch.id,
      bestOfferId: bestOffer?.id,
      bestPriceCents: bestOffer?.totalPriceCents,
      currency: bestOffer?.currency ?? "USD",
      bestDepartureDate: bestOffer ? new Date(formatISO(bestOffer.outboundDepartureTime ?? observedAt, { representation: "date" })) : null,
      bestReturnDate: bestOffer ? new Date(formatISO(bestOffer.returnDepartureTime ?? observedAt, { representation: "date" })) : null,
      isNewHistoricalLow: isNewLow,
      priceChangeFromPreviousSnapshotCents: priceChange,
      priceChangePercentFromPreviousSnapshot: percentChange(bestOffer?.totalPriceCents, previousSnapshot?.bestPriceCents),
      checkedAt: observedAt,
    },
  });

  const shouldAlert = shouldSendAlert({
    alertType: watch.alertType,
    currentBestPriceCents: bestOffer?.totalPriceCents,
    previousSnapshotPriceCents: previousSnapshot?.bestPriceCents,
    previousHistoricalLowestPriceCents,
    alertDollarThresholdCents: watch.alertDollarThresholdCents,
    alertPercentThreshold: watch.alertPercentThreshold,
  });

  let alertCreated = false;
  if (shouldAlert && bestOffer) {
    const title = isNewLow ? `New low for ${watch.origin} to ${watch.destination}` : `Fare drop for ${watch.origin} to ${watch.destination}`;
    const message = explainBestOption({
      currentPriceCents: bestOffer.totalPriceCents,
      previousPriceCents: previousSnapshot?.bestPriceCents,
      priorHistoricalLowCents: previousHistoricalLowestPriceCents,
      stops: bestOffer.numberOfStops,
      layoverMinutes: bestOffer.layoverMinutes,
    });
    await prisma.alert.create({
      data: {
        flightWatchId: watch.id,
        dailyPriceSnapshotId: snapshot.id,
        type: watch.alertType,
        channel: process.env.RESEND_API_KEY ? "EMAIL" : "LOG",
        title,
        message,
        sentAt: observedAt,
        status: process.env.RESEND_API_KEY ? "SENT" : "LOGGED",
      },
    });
    console.log(`[Flightwatch alert] ${title}: ${message}`);
    alertCreated = true;
  }

  await prisma.flightWatch.update({
    where: { id: watch.id },
    data: {
      currentBestPriceCents: bestOffer?.totalPriceCents,
      historicalLowestPriceCents:
        firstObservedLow || isNewLow ? bestOffer?.totalPriceCents : watch.historicalLowestPriceCents,
      lastCheckedAt: observedAt,
      lastAlertedAt: alertCreated ? observedAt : watch.lastAlertedAt,
    },
  });

  return {
    watchId: watch.id,
    offersObserved: createdOffers.length,
    qualifyingOffers: eligibleOffers.length,
    bestPriceCents: bestOffer?.totalPriceCents,
    isNewHistoricalLow: isNewLow,
    alertCreated,
    message: bestOffer
      ? `Best qualifying fare is ${formatMoney(bestOffer.totalPriceCents)}.`
      : "We checked your dates, but no flights met your current filters.",
  };
}

export async function runDailyPriceChecks() {
  const watches = await prisma.flightWatch.findMany({ where: { isActive: true }, select: { id: true } });
  const results = [];
  for (const watch of watches) {
    results.push(await runPriceCheckForWatch(watch.id));
  }
  return results;
}
