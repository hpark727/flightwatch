import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Briefcase, Clock, PlaneTakeoff } from "lucide-react";
import { PriceHistoryChart } from "@/components/charts/price-history-chart";
import { CheckPriceButton } from "@/components/check-price-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { explainBestOption } from "@/lib/services/explanations";
import { formatMoney, formatShortDate, parseJsonArray } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function minutesLabel(minutes?: number | null) {
  if (!minutes) return "-";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export default async function WatchDetailPage({ params }: Params) {
  const { id } = await params;
  const watch = await prisma.flightWatch.findUnique({
    where: { id },
    include: {
      datePairs: { orderBy: [{ departureDate: "asc" }, { returnDate: "asc" }] },
      snapshots: { orderBy: { checkedAt: "asc" }, include: { bestOffer: true } },
      alerts: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!watch) notFound();

  const latestSnapshot = watch.snapshots.at(-1);
  const previousSnapshot = watch.snapshots.at(-2);
  const bestOffer = latestSnapshot?.bestOffer;
  const historicalMin = watch.snapshots.reduce<number | null>((min, snapshot) => {
    if (snapshot.bestPriceCents == null) return min;
    return min == null || snapshot.bestPriceCents < min ? snapshot.bestPriceCents : min;
  }, null);
  const percentFromMin =
    bestOffer?.totalPriceCents && historicalMin
      ? (((bestOffer.totalPriceCents - historicalMin) / historicalMin) * 100).toFixed(1)
      : null;
  const explanation = explainBestOption({
    currentPriceCents: bestOffer?.totalPriceCents,
    previousPriceCents: previousSnapshot?.bestPriceCents,
    historicalLowCents: historicalMin,
    priorHistoricalLowCents: latestSnapshot?.isNewHistoricalLow ? previousSnapshot?.bestPriceCents : null,
    stops: bestOffer?.numberOfStops,
    layoverMinutes: bestOffer?.layoverMinutes,
    noOffers: !bestOffer,
  });
  const blocked = parseJsonArray(watch.blockedDatesJson);
  const airlines = parseJsonArray(watch.preferredAirlinesJson);
  const totalDurationMinutes =
    bestOffer?.outboundDurationMinutes != null && bestOffer.returnDurationMinutes != null
      ? bestOffer.outboundDurationMinutes + bestOffer.returnDurationMinutes
      : null;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950">
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Watch details</p>
          <h1 className="mt-2 font-mono text-4xl font-bold tracking-normal text-slate-950">{watch.origin} → {watch.destination}</h1>
          <p className="mt-2 text-slate-500">
            {formatShortDate(watch.earliestDepartureDate)} to {formatShortDate(watch.latestReturnDate)} · {watch.minTripDays}-{watch.maxTripDays} days · {watch.travelers} traveler{watch.travelers === 1 ? "" : "s"}
          </p>
        </div>
        <CheckPriceButton watchId={watch.id} />
      </div>

      <section className="mt-8 grid gap-5 lg:grid-cols-4">
        <Card>
          <CardContent>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current best</p>
            <p className="mt-2 text-3xl font-bold text-slate-950">{formatMoney(watch.currentBestPriceCents)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Historical low</p>
            <p className="mt-2 text-3xl font-bold text-emerald-700">{formatMoney(watch.historicalLowestPriceCents)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Valid date pairs</p>
            <p className="mt-2 text-3xl font-bold text-slate-950">{watch.datePairs.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Last scan</p>
            <p className="mt-2 text-xl font-bold text-slate-950">{formatShortDate(watch.lastCheckedAt)}</p>
          </CardContent>
        </Card>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-950">Best current itinerary</h2>
          </CardHeader>
          <CardContent className="grid gap-5">
            {bestOffer ? (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-4xl font-bold text-slate-950">{formatMoney(bestOffer.totalPriceCents)}</p>
                    <p className="mt-1 text-sm text-slate-500">{bestOffer.airline} {bestOffer.flightNumber}</p>
                  </div>
                  <Badge tone={latestSnapshot?.isNewHistoricalLow ? "green" : "neutral"}>{latestSnapshot?.isNewHistoricalLow ? "New low" : "Best found"}</Badge>
                </div>
                <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                  <p><PlaneTakeoff className="mr-2 inline h-4 w-4 text-teal-700" />{watch.origin} to {watch.destination}</p>
                  <p><Clock className="mr-2 inline h-4 w-4 text-teal-700" />{minutesLabel(totalDurationMinutes)} total</p>
                  <p>Depart: <span className="font-semibold text-slate-900">{formatShortDate(bestOffer.outboundDepartureTime)}</span></p>
                  <p>Return: <span className="font-semibold text-slate-900">{formatShortDate(bestOffer.returnDepartureTime)}</span></p>
                  <p>Stops: <span className="font-semibold text-slate-900">{bestOffer.numberOfStops}</span></p>
                  <p>Layover: <span className="font-semibold text-slate-900">{minutesLabel(bestOffer.layoverMinutes)}</span></p>
                  <p>Cabin: <span className="font-semibold text-slate-900">{bestOffer.cabinClass.replace("_", " ")}</span></p>
                  <p><Briefcase className="mr-2 inline h-4 w-4 text-teal-700" />Checked bag {bestOffer.hasCheckedBag ? "included" : "not included"}</p>
                </div>
                <p className="rounded-md bg-teal-50 p-4 text-sm leading-6 text-teal-950">{explanation}</p>
              </>
            ) : (
              <p className="rounded-md bg-amber-50 p-4 text-sm text-amber-900">{explanation}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <h2 className="text-lg font-semibold text-slate-950">Price history</h2>
              <p className="text-sm text-slate-500">
                Today: {formatMoney(latestSnapshot?.bestPriceCents)} · {percentFromMin ? `${percentFromMin}% from min` : "No minimum yet"}
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <PriceHistoryChart snapshots={watch.snapshots} />
          </CardContent>
        </Card>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-950">Preferences</h2>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-slate-600">
            <p>Cabin: <span className="font-semibold text-slate-900">{watch.cabinClass.replace("_", " ")}</span></p>
            <p>Maximum stops: <span className="font-semibold text-slate-900">{watch.maxStops.replace("_", " ")}</span></p>
            <p>Budget: <span className="font-semibold text-slate-900">{formatMoney(watch.maxBudgetCents)}</span></p>
            <p>Departure time: <span className="font-semibold text-slate-900">{watch.departureTimePreference}</span></p>
            <p>Preferred airlines: <span className="font-semibold text-slate-900">{airlines.length ? airlines.join(", ") : "Any"}</span></p>
            <p>Blocked dates: <span className="font-semibold text-slate-900">{blocked.length ? blocked.join(", ") : "None"}</span></p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-950">Alert log</h2>
          </CardHeader>
          <CardContent className="grid gap-3">
            {watch.alerts.slice(0, 5).map((alert) => (
              <div key={alert.id} className="rounded-md border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-950">{alert.title}</p>
                  <Badge tone={alert.status === "SENT" || alert.status === "LOGGED" ? "green" : "amber"}>{alert.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-500">{alert.message}</p>
              </div>
            ))}
            {!watch.alerts.length ? <p className="text-sm text-slate-500">No alerts yet.</p> : null}
          </CardContent>
        </Card>
      </section>

      <section className="mt-5 grid gap-5">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-950">Historical searches</h2>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="py-2">Checked</th>
                  <th>Lowest price</th>
                  <th>Departure</th>
                  <th>Return</th>
                  <th>Airline</th>
                  <th>Stops</th>
                  <th>New low</th>
                  <th>Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...watch.snapshots].reverse().map((snapshot) => (
                  <tr key={snapshot.id}>
                    <td className="py-3">{formatShortDate(snapshot.checkedAt)}</td>
                    <td className="font-semibold">{formatMoney(snapshot.bestPriceCents)}</td>
                    <td>{formatShortDate(snapshot.bestDepartureDate)}</td>
                    <td>{formatShortDate(snapshot.bestReturnDate)}</td>
                    <td>{snapshot.bestOffer?.airline ?? "-"}</td>
                    <td>{snapshot.bestOffer?.numberOfStops ?? "-"}</td>
                    <td>{snapshot.isNewHistoricalLow ? "Yes" : "No"}</td>
                    <td>{watch.alerts.some((alert) => alert.dailyPriceSnapshotId === snapshot.id) ? "Sent/logged" : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-slate-950">Valid date-pair explorer</h2>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="py-2">Departure</th>
                  <th>Return</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {watch.datePairs.slice(0, 120).map((pair) => (
                  <tr key={pair.id}>
                    <td className="py-3">{formatShortDate(pair.departureDate)}</td>
                    <td>{formatShortDate(pair.returnDate)}</td>
                    <td>{pair.tripLengthDays} days</td>
                    <td>{pair.isValid ? "Valid" : "Excluded"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {watch.datePairs.length > 120 ? <p className="mt-3 text-xs text-slate-500">Showing first 120 date pairs.</p> : null}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
