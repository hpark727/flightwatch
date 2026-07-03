import { z } from "zod";

export const cabinClassSchema = z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"]);
export const maxStopsSchema = z.enum(["NONSTOP", "UP_TO_ONE", "ANY"]);
export const departureTimePreferenceSchema = z.enum(["ANY", "MORNING", "AFTERNOON", "EVENING"]);
export const alertTypeSchema = z.enum(["NEW_LOW", "DOLLAR_DROP", "PERCENT_DROP"]);

const airportCode = z
  .string()
  .trim()
  .min(3, "Use a 3-letter airport or city code.")
  .max(3, "Use a 3-letter airport or city code.")
  .regex(/^[A-Za-z]{3}$/, "Airport codes must contain letters only.")
  .transform((value) => value.toUpperCase());

const optionalMoneyDollars = z
  .preprocess(
    (value) => (value === "" || value == null ? null : Math.round(Number(value) * 100)),
    z.number().int().positive().nullable(),
  );

const optionalPercent = z.preprocess(
  (value) => (value === "" || value == null ? null : Number(value)),
  z.number().positive().nullable(),
);

export const watchInputSchema = z
  .object({
    origin: airportCode,
    destination: airportCode,
    earliestDepartureDate: z.coerce.date(),
    latestReturnDate: z.coerce.date(),
    blockedDates: z.array(z.string()).default([]),
    minTripDays: z.coerce.number().int().min(1),
    maxTripDays: z.coerce.number().int().min(1),
    travelers: z.coerce.number().int().min(1).max(9).default(1),
    cabinClass: cabinClassSchema.default("ECONOMY"),
    maxStops: maxStopsSchema.default("ANY"),
    maxBudget: optionalMoneyDollars,
    departureTimePreference: departureTimePreferenceSchema.default("ANY"),
    preferredAirlines: z
      .union([z.string(), z.array(z.string())])
      .default([])
      .transform((value) =>
        Array.isArray(value)
          ? value.map((item) => item.trim()).filter(Boolean)
          : value.split(",").map((item) => item.trim()).filter(Boolean),
      ),
    checkedBagRequired: z.coerce.boolean().default(false),
    alertType: alertTypeSchema.default("NEW_LOW"),
    alertDollarThreshold: optionalMoneyDollars,
    alertPercentThreshold: optionalPercent,
  })
  .superRefine((value, ctx) => {
    if (value.origin === value.destination) {
      ctx.addIssue({ code: "custom", path: ["destination"], message: "Destination must differ from origin." });
    }
    if (value.latestReturnDate <= value.earliestDepartureDate) {
      ctx.addIssue({ code: "custom", path: ["latestReturnDate"], message: "Latest return must be after earliest departure." });
    }
    if (value.minTripDays > value.maxTripDays) {
      ctx.addIssue({ code: "custom", path: ["maxTripDays"], message: "Maximum trip length must be at least the minimum." });
    }
  });

export type WatchInput = z.infer<typeof watchInputSchema>;
