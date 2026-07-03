import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  isAfter,
  isBefore,
  isEqual,
  parseISO,
  startOfDay,
} from "date-fns";

export type DatePairInput = {
  earliestDepartureDate: Date;
  latestReturnDate: Date;
  minTripDays: number;
  maxTripDays: number;
  blockedDates?: Date[];
};

export type GeneratedDatePair = {
  departureDate: Date;
  returnDate: Date;
  tripLengthDays: number;
};

function toDateKey(date: Date) {
  return startOfDay(date).toISOString().slice(0, 10);
}

export function parseDateOnly(value: string) {
  return startOfDay(parseISO(value));
}

export function dateOnlyKey(value: Date | string) {
  return toDateKey(typeof value === "string" ? parseDateOnly(value) : value);
}

export function generateDatePairs(input: DatePairInput): GeneratedDatePair[] {
  const earliest = startOfDay(input.earliestDepartureDate);
  const latest = startOfDay(input.latestReturnDate);
  const blocked = new Set((input.blockedDates ?? []).map(toDateKey));

  if (input.minTripDays < 1 || input.maxTripDays < input.minTripDays) return [];
  if (isAfter(earliest, latest) || isEqual(earliest, latest)) return [];

  const pairs = new Map<string, GeneratedDatePair>();
  const departureDays = eachDayOfInterval({ start: earliest, end: latest });

  for (const departureDate of departureDays) {
    for (let tripLengthDays = input.minTripDays; tripLengthDays <= input.maxTripDays; tripLengthDays++) {
      const returnDate = addDays(departureDate, tripLengthDays);
      if (isAfter(returnDate, latest)) continue;
      if (isBefore(returnDate, departureDate) || isEqual(returnDate, departureDate)) continue;

      const tripDays = eachDayOfInterval({ start: departureDate, end: returnDate });
      const overlapsBlockedDate = tripDays.some((day) => blocked.has(toDateKey(day)));
      if (overlapsBlockedDate) continue;

      const measuredLength = differenceInCalendarDays(returnDate, departureDate);
      if (measuredLength < input.minTripDays || measuredLength > input.maxTripDays) continue;

      pairs.set(`${toDateKey(departureDate)}:${toDateKey(returnDate)}`, {
        departureDate,
        returnDate,
        tripLengthDays: measuredLength,
      });
    }
  }

  return [...pairs.values()];
}
