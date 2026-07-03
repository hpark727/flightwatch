import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const snapshots = await prisma.dailyPriceSnapshot.findMany({
    where: { flightWatchId: id },
    include: { bestOffer: true },
    orderBy: { checkedAt: "asc" },
  });
  return NextResponse.json({ snapshots });
}
