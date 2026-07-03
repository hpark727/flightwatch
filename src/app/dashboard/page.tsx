import Link from "next/link";
import { Plus } from "lucide-react";
import { AdvanceSimulationButton } from "@/components/advance-simulation-button";
import { CheckPriceButton } from "@/components/check-price-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDemoUser } from "@/lib/demo-user";
import { prisma } from "@/lib/prisma";
import { formatMoney, formatShortDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

function statusFor(watch: {
  currentBestPriceCents: number | null;
  snapshots: { isNewHistoricalLow: boolean; priceChangeFromPreviousSnapshotCents: number | null }[];
}) {
  const latest = watch.snapshots[0];
  if (!latest || watch.currentBestPriceCents == null) return { label: "Not checked yet", tone: "neutral" as const };
  if (latest.isNewHistoricalLow) return { label: "New low", tone: "green" as const };
  if ((latest.priceChangeFromPreviousSnapshotCents ?? 0) < 0) return { label: "Price dropped", tone: "blue" as const };
  if ((latest.priceChangeFromPreviousSnapshotCents ?? 0) > 0) return { label: "Price increased", tone: "amber" as const };
  return { label: "No change", tone: "neutral" as const };
}

export default async function DashboardPage() {
  const user = await getDemoUser();
  const watches = await prisma.flightWatch.findMany({
    where: { userId: user.id, isActive: true },
    include: {
      snapshots: { orderBy: { checkedAt: "desc" }, take: 2, include: { bestOffer: true } },
      _count: { select: { datePairs: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Demo dashboard</p>
          <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">Active flight watches</h1>
          <p className="mt-2 text-slate-500">Monitor flexible date windows and catch the next new low.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdvanceSimulationButton />
          <Button asChild>
            <Link href="/watches/new">
              <Plus className="h-4 w-4" />
              Create a new watch
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {watches.map((watch) => {
          const status = statusFor(watch);
          const latest = watch.snapshots[0];
          const bestOffer = latest?.bestOffer;
          return (
            <Card key={watch.id}>
              <CardContent className="grid gap-5">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/watches/${watch.id}`} className="group">
                    <p className="font-mono text-3xl font-bold tracking-normal text-slate-950 group-hover:text-teal-700">
                      {watch.origin} → {watch.destination}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatShortDate(watch.earliestDepartureDate)} to {formatShortDate(watch.latestReturnDate)} · {watch.minTripDays}-{watch.maxTripDays} days
                    </p>
                  </Link>
                  <Badge tone={status.tone}>{status.label}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current best</p>
                    <p className="mt-1 text-3xl font-bold text-slate-950">{formatMoney(watch.currentBestPriceCents)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Historical low</p>
                    <p className="mt-1 text-2xl font-bold text-emerald-700">{formatMoney(watch.historicalLowestPriceCents)}</p>
                  </div>
                </div>
                <dl className="grid gap-2 text-sm text-slate-600">
                  <div className="flex justify-between gap-3">
                    <dt>Change since yesterday</dt>
                    <dd className="font-semibold text-slate-900">{latest?.priceChangeFromPreviousSnapshotCents == null ? "-" : formatMoney(latest.priceChangeFromPreviousSnapshotCents)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Best date pair</dt>
                    <dd className="font-semibold text-slate-900">{latest?.bestDepartureDate ? `${formatShortDate(latest.bestDepartureDate)}-${formatShortDate(latest.bestReturnDate)}` : "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Airline / stops</dt>
                    <dd className="font-semibold text-slate-900">{bestOffer ? `${bestOffer.airline}, ${bestOffer.numberOfStops} stop${bestOffer.numberOfStops === 1 ? "" : "s"}` : "-"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Date pairs</dt>
                    <dd className="font-semibold text-slate-900">{watch._count.datePairs}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Last checked</dt>
                    <dd className="font-semibold text-slate-900">{formatShortDate(watch.lastCheckedAt)}</dd>
                  </div>
                </dl>
                <CheckPriceButton watchId={watch.id} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!watches.length ? (
        <div className="mt-12 rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-950">No watches yet.</p>
          <p className="mt-2 text-sm text-slate-500">Create a flexible-date watch to generate valid trip combinations.</p>
        </div>
      ) : null}
    </main>
  );
}
