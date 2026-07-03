import type { AlertType } from "@/generated/prisma/enums";

export type AlertDecisionInput = {
  alertType: AlertType;
  currentBestPriceCents?: number | null;
  previousSnapshotPriceCents?: number | null;
  previousHistoricalLowestPriceCents?: number | null;
  alertDollarThresholdCents?: number | null;
  alertPercentThreshold?: number | null;
};

export function isNewHistoricalLow(current?: number | null, previousHistorical?: number | null) {
  return current != null && previousHistorical != null && current < previousHistorical;
}

export function shouldSendAlert(input: AlertDecisionInput) {
  const current = input.currentBestPriceCents;
  const previous = input.previousSnapshotPriceCents;
  if (current == null) return false;

  if (input.alertType === "NEW_LOW") {
    return isNewHistoricalLow(current, input.previousHistoricalLowestPriceCents);
  }

  if (previous == null || current >= previous) return false;
  const drop = previous - current;

  if (input.alertType === "DOLLAR_DROP") {
    return drop >= (input.alertDollarThresholdCents ?? 0);
  }

  const percentDrop = (drop / previous) * 100;
  return percentDrop >= (input.alertPercentThreshold ?? 0);
}
