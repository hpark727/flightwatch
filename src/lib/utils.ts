import { clsx, type ClassValue } from "clsx";
import { format } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(cents?: number | null, currency = "USD") {
  if (cents == null) return "No fare";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatShortDate(value?: Date | string | null) {
  if (!value) return "Not checked";
  return format(new Date(value), "MMM d, yyyy");
}

export function parseJsonArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}
