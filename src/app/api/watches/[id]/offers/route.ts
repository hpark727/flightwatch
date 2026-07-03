import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offers = await prisma.flightOffer.findMany({
    where: { flightWatchId: id },
    include: { datePair: true },
    orderBy: { observedAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ offers });
}
