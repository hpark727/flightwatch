"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plane, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/field";

export function WatchForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const blockedDates = String(payload.blockedDates ?? "")
      .split(",")
      .map((date) => date.trim())
      .filter(Boolean);
    const response = await fetch("/api/watches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        blockedDates,
        checkedBagRequired: form.get("checkedBagRequired") === "on",
      }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error ?? "Could not create this watch.");
      return;
    }
    router.push(`/watches/${data.watch.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Plane className="h-5 w-5 text-teal-700" />
            <h2 className="text-lg font-semibold text-slate-950">Route</h2>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="origin">Origin airport or city code</Label>
            <Input id="origin" name="origin" placeholder="NYC" defaultValue="NYC" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="destination">Destination airport or city code</Label>
            <Input id="destination" name="destination" placeholder="LAX" defaultValue="LAX" required />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-500 md:col-span-2">
            <input type="checkbox" disabled className="h-4 w-4" />
            Nearby airports coming soon
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-950">Travel availability</h2>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="earliestDepartureDate">Earliest departure</Label>
            <Input id="earliestDepartureDate" name="earliestDepartureDate" type="date" defaultValue="2026-09-10" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="latestReturnDate">Latest return</Label>
            <Input id="latestReturnDate" name="latestReturnDate" type="date" defaultValue="2026-09-24" required />
          </div>
          <div className="grid gap-2 md:col-span-2">
            <Label htmlFor="blockedDates">Unavailable dates</Label>
            <Input id="blockedDates" name="blockedDates" placeholder="2026-09-16, 2026-09-17" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="minTripDays">Minimum trip days</Label>
            <Input id="minTripDays" name="minTripDays" type="number" min="1" defaultValue="5" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="maxTripDays">Maximum trip days</Label>
            <Input id="maxTripDays" name="maxTripDays" type="number" min="1" defaultValue="8" required />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-950">Flight preferences</h2>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor="travelers">Travelers</Label>
            <Input id="travelers" name="travelers" type="number" min="1" max="9" defaultValue="1" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cabinClass">Cabin class</Label>
            <Select id="cabinClass" name="cabinClass" defaultValue="ECONOMY">
              <option value="ECONOMY">Economy</option>
              <option value="PREMIUM_ECONOMY">Premium Economy</option>
              <option value="BUSINESS">Business</option>
              <option value="FIRST">First</option>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="maxStops">Maximum stops</Label>
            <Select id="maxStops" name="maxStops" defaultValue="ANY">
              <option value="NONSTOP">Nonstop only</option>
              <option value="UP_TO_ONE">Up to 1 stop</option>
              <option value="ANY">Any number</option>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="maxBudget">Max budget</Label>
            <Input id="maxBudget" name="maxBudget" type="number" min="1" placeholder="650" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="departureTimePreference">Departure time</Label>
            <Select id="departureTimePreference" name="departureTimePreference" defaultValue="ANY">
              <option value="ANY">Any time</option>
              <option value="MORNING">Morning</option>
              <option value="AFTERNOON">Afternoon</option>
              <option value="EVENING">Evening</option>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="preferredAirlines">Preferred airlines</Label>
            <Input id="preferredAirlines" name="preferredAirlines" placeholder="Delta, JetBlue" />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input name="checkedBagRequired" type="checkbox" className="h-4 w-4" />
            Checked bag required
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-teal-700" />
            <h2 className="text-lg font-semibold text-slate-950">Alerts and future AI</h2>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor="alertType">Alert rule</Label>
            <Select id="alertType" name="alertType" defaultValue="NEW_LOW">
              <option value="NEW_LOW">New all-time low</option>
              <option value="DOLLAR_DROP">Dollar drop</option>
              <option value="PERCENT_DROP">Percent drop</option>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="alertDollarThreshold">Dollar threshold</Label>
            <Input id="alertDollarThreshold" name="alertDollarThreshold" type="number" min="1" placeholder="50" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="alertPercentThreshold">Percent threshold</Label>
            <Input id="alertPercentThreshold" name="alertPercentThreshold" type="number" min="1" placeholder="10" />
          </div>
          <div className="grid gap-2 md:col-span-3">
            <Label htmlFor="plainEnglish">Describe your trip in plain English</Label>
            <Textarea id="plainEnglish" disabled placeholder="Coming soon" />
          </div>
        </CardContent>
      </Card>

      {error ? <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
      <Button type="submit" disabled={loading} className="w-full md:w-fit">
        {loading ? "Creating watch" : "Create flight watch"}
      </Button>
    </form>
  );
}
