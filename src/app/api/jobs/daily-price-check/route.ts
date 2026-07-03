import { NextResponse } from "next/server";
import { runDailyPriceChecks } from "@/lib/services/price-check";

export async function POST(request: Request) {
  const expectedSecret = process.env.CRON_SECRET;
  if (expectedSecret && request.headers.get("x-cron-secret") !== expectedSecret) {
    return NextResponse.json({ error: "Invalid cron secret." }, { status: 401 });
  }
  const results = await runDailyPriceChecks();
  return NextResponse.json({ checked: results.length, results });
}
