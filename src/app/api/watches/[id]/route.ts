import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { watchInputSchema } from "@/lib/validation/watch";
import { regenerateDatePairsForWatch } from "@/lib/services/date-pair-repository";

type Params = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Params) {
  const { id } = await params;
  const watch = await prisma.flightWatch.findUnique({
    where: { id },
    include: {
      datePairs: { orderBy: [{ departureDate: "asc" }, { returnDate: "asc" }] },
      snapshots: { orderBy: { checkedAt: "desc" } },
      alerts: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!watch) return NextResponse.json({ error: "Flight watch not found." }, { status: 404 });
  return NextResponse.json({ watch });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = watchInputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid watch fields.", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const input = parsed.data;
  const watch = await prisma.flightWatch.update({
    where: { id },
    data: {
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
  const pairs = await regenerateDatePairsForWatch(id);
  return NextResponse.json({ watch, datePairCount: pairs.length });
}

export async function DELETE(_: Request, { params }: Params) {
  const { id } = await params;
  await prisma.flightWatch.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
