import { NextResponse } from "next/server";
import { runPriceCheckForWatch } from "@/lib/services/price-check";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await runPriceCheckForWatch(id);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Flight data is temporarily unavailable." },
      { status: 500 },
    );
  }
}
