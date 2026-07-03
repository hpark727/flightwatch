"use client";

import { format } from "date-fns";
import { CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = {
  checkedAt: string | Date;
  bestPriceCents: number | null;
  isNewHistoricalLow: boolean;
};

export function PriceHistoryChart({ snapshots }: { snapshots: Point[] }) {
  const data = snapshots
    .filter((snapshot) => snapshot.bestPriceCents != null)
    .map((snapshot) => ({
      date: format(new Date(snapshot.checkedAt), "MMM d"),
      price: Math.round((snapshot.bestPriceCents ?? 0) / 100),
      isNewLow: snapshot.isNewHistoricalLow,
    }));
  const minPoint = data.reduce<(typeof data)[number] | null>((min, point) => (!min || point.price < min.price ? point : min), null);

  if (!data.length) {
    return <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">No price history yet.</div>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ left: 4, right: 24, top: 18, bottom: 0 }}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
          <YAxis tickFormatter={(value) => `$${value}`} tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 12 }} width={56} />
          <Tooltip formatter={(value) => [`$${value}`, "Best fare"]} labelClassName="text-slate-900" />
          <Line type="monotone" dataKey="price" stroke="#0f766e" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
          {minPoint ? <ReferenceDot x={minPoint.date} y={minPoint.price} r={6} fill="#10b981" stroke="#065f46" /> : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
