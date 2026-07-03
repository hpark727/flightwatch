import { NextResponse } from "next/server";
import { regenerateDatePairsForWatch } from "@/lib/services/date-pair-repository";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pairs = await regenerateDatePairsForWatch(id);
  return NextResponse.json({ datePairCount: pairs.length, pairs });
}
