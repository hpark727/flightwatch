import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDemoUser } from "@/lib/demo-user";
import { watchInputSchema } from "@/lib/validation/watch";
import { regenerateDatePairsForWatch } from "@/lib/services/date-pair-repository";

export async function GET() {
  const user = await getDemoUser();
  const watches = await prisma.flightWatch.findMany({
    where: { userId: user.id },
    include: {
      snapshots: { orderBy: { checkedAt: "desc" }, take: 2 },
      alerts: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { datePairs: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ watches });
}

export async function POST(request: Request) {
  const json = await request.json();
  const parsed = watchInputSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const user = await getDemoUser();
  const input = parsed.data;
  const watch = await prisma.flightWatch.create({
    data: {
      userId: user.id,
      origin: input.origin,
      destination: input.destination,
      earliestDepartureDate: input.earliestDepartureDate,
      latestReturnDate: input.latestReturnDate,
      blockedDatesJson: input.blockedDates,
      minTripDays: input.minTripDays,
      maxTripDays: input.maxTripDays,
      travelers: input.travelers,
      cabinClass: input.cabinClass,
      maxStops: input.maxStops,
      maxBudgetCents: input.maxBudget,
      departureTimePreference: input.departureTimePreference,
      preferredAirlinesJson: input.preferredAirlines,
      checkedBagRequired: input.checkedBagRequired,
      alertType: input.alertType,
      alertDollarThresholdCents: input.alertDollarThreshold,
      alertPercentThreshold: input.alertPercentThreshold,
    },
  });

  const pairs = await regenerateDatePairsForWatch(watch.id);
  if (!pairs.length) {
    return NextResponse.json(
      { watch, warning: "No valid trips match these dates and trip-length limits." },
      { status: 201 },
    );
  }

  return NextResponse.json({ watch, datePairCount: pairs.length }, { status: 201 });
}
