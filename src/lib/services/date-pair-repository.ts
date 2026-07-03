import { prisma } from "@/lib/prisma";
import { generateDatePairs, parseDateOnly } from "@/lib/flight/date-pairs";
import { parseJsonArray } from "@/lib/utils";

export async function regenerateDatePairsForWatch(watchId: string) {
  const watch = await prisma.flightWatch.findUnique({ where: { id: watchId } });
  if (!watch) throw new Error("Flight watch not found.");

  const blockedDates = parseJsonArray(watch.blockedDatesJson).map(parseDateOnly);
  const pairs = generateDatePairs({
    earliestDepartureDate: watch.earliestDepartureDate,
    latestReturnDate: watch.latestReturnDate,
    minTripDays: watch.minTripDays,
    maxTripDays: watch.maxTripDays,
    blockedDates,
  });

  await prisma.datePair.deleteMany({ where: { flightWatchId: watch.id } });
  if (pairs.length) {
    await prisma.datePair.createMany({
      data: pairs.map((pair) => ({
        flightWatchId: watch.id,
        departureDate: pair.departureDate,
        returnDate: pair.returnDate,
        tripLengthDays: pair.tripLengthDays,
        isValid: true,
      })),
      skipDuplicates: true,
    });
  }

  return pairs;
}
