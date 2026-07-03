import { prisma } from "../src/lib/prisma";
import { DEMO_USER_EMAIL } from "../src/lib/demo-user";
import { advanceSimulationDay } from "../src/lib/flight/simulation";
import { regenerateDatePairsForWatch } from "../src/lib/services/date-pair-repository";
import { runPriceCheckForWatch } from "../src/lib/services/price-check";

async function createWatch(data: {
  origin: string;
  destination: string;
  earliestDepartureDate: string;
  latestReturnDate: string;
  minTripDays: number;
  maxTripDays: number;
  maxStops: "NONSTOP" | "UP_TO_ONE" | "ANY";
  maxBudgetCents?: number;
  preferredAirlinesJson?: string[];
  checkedBagRequired?: boolean;
}) {
  const user = await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    update: { name: "Demo Traveler" },
    create: { email: DEMO_USER_EMAIL, name: "Demo Traveler" },
  });

  const watch = await prisma.flightWatch.create({
    data: {
      userId: user.id,
      origin: data.origin,
      destination: data.destination,
      earliestDepartureDate: new Date(data.earliestDepartureDate),
      latestReturnDate: new Date(data.latestReturnDate),
      blockedDatesJson: data.origin === "JFK" ? ["2026-10-18"] : [],
      minTripDays: data.minTripDays,
      maxTripDays: data.maxTripDays,
      travelers: 1,
      cabinClass: "ECONOMY",
      maxStops: data.maxStops,
      maxBudgetCents: data.maxBudgetCents,
      departureTimePreference: "ANY",
      preferredAirlinesJson: data.preferredAirlinesJson ?? [],
      checkedBagRequired: data.checkedBagRequired ?? false,
      alertType: "NEW_LOW",
    },
  });
  await regenerateDatePairsForWatch(watch.id);
  return watch;
}

async function main() {
  await prisma.alert.deleteMany();
  await prisma.dailyPriceSnapshot.deleteMany();
  await prisma.flightOffer.deleteMany();
  await prisma.datePair.deleteMany();
  await prisma.flightWatch.deleteMany();
  await prisma.user.deleteMany({ where: { email: DEMO_USER_EMAIL } });

  const watches = await Promise.all([
    createWatch({
      origin: "NYC",
      destination: "LAX",
      earliestDepartureDate: "2026-09-10",
      latestReturnDate: "2026-09-24",
      minTripDays: 5,
      maxTripDays: 8,
      maxStops: "UP_TO_ONE",
      maxBudgetCents: 70000,
    }),
    createWatch({
      origin: "JFK",
      destination: "TYO",
      earliestDepartureDate: "2026-10-10",
      latestReturnDate: "2026-10-28",
      minTripDays: 7,
      maxTripDays: 12,
      maxStops: "ANY",
      preferredAirlinesJson: ["ANA", "Japan Airlines", "Delta"],
    }),
    createWatch({
      origin: "EWR",
      destination: "MIA",
      earliestDepartureDate: "2026-08-14",
      latestReturnDate: "2026-08-25",
      minTripDays: 3,
      maxTripDays: 6,
      maxStops: "NONSTOP",
      checkedBagRequired: true,
      maxBudgetCents: 42000,
    }),
  ]);

  for (let day = 0; day < 10; day++) {
    for (const watch of watches) {
      await runPriceCheckForWatch(watch.id);
    }
    advanceSimulationDay();
  }

  console.log(`Seeded ${watches.length} demo watches with price history.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
