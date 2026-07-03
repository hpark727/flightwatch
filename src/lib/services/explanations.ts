import { formatMoney } from "@/lib/utils";

type ExplanationInput = {
  currentPriceCents?: number | null;
  previousPriceCents?: number | null;
  historicalLowCents?: number | null;
  priorHistoricalLowCents?: number | null;
  stops?: number | null;
  layoverMinutes?: number | null;
  noOffers?: boolean;
};

export function explainBestOption(input: ExplanationInput) {
  if (input.noOffers || input.currentPriceCents == null) {
    return "No fares met your current filters today.";
  }

  const pieces = ["This is the lowest qualifying fare currently found."];
  if (input.priorHistoricalLowCents != null && input.currentPriceCents < input.priorHistoricalLowCents) {
    pieces.push(`It is ${formatMoney(input.priorHistoricalLowCents - input.currentPriceCents)} below the prior historical low.`);
  } else if (input.previousPriceCents != null && input.currentPriceCents < input.previousPriceCents) {
    pieces.push(`It is ${formatMoney(input.previousPriceCents - input.currentPriceCents)} below yesterday's best price.`);
  } else if (input.historicalLowCents != null && input.currentPriceCents > input.historicalLowCents) {
    pieces.push(`It is ${formatMoney(input.currentPriceCents - input.historicalLowCents)} above the absolute low recorded for this watch.`);
  }

  if (input.stops === 0) pieces.push("It is nonstop.");
  if (input.stops === 1 && input.layoverMinutes) pieces.push(`It has one stop with a ${Math.round(input.layoverMinutes / 5) * 5} minute layover.`);
  return pieces.join(" ");
}
