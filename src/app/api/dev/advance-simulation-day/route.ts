import { NextResponse } from "next/server";
import { advanceSimulationDay } from "@/lib/flight/simulation";

export async function POST() {
  const simulationDate = advanceSimulationDay();
  return NextResponse.json({ simulationDate });
}
