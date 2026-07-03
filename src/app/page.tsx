import Link from "next/link";
import { ArrowRight, BellRing, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Home() {
  return (
    <main>
      <section
        className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1800&q=80')",
        }}
        aria-label="Airplane wing above clouds"
      >
        <div className="absolute inset-0 bg-slate-950/45" />
        <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col justify-center px-4 pb-24 pt-20 sm:px-6 lg:px-8">
          <div className="max-w-3xl text-white">
            <h1 className="text-5xl font-bold tracking-normal sm:text-6xl">Track flexible flight dates. Catch the lowest fare.</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-100">
              Choose when you are available, set your trip length, and get notified when a new lowest price appears.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <Link href="/watches/new">
                  Create a flight watch
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/dashboard">View demo dashboard</Link>
              </Button>
            </div>
          </div>
          <Card className="mt-12 max-w-md border-white/20 bg-white/95">
            <CardContent className="grid gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-2xl font-bold tracking-normal text-slate-950">NYC → LAX</p>
                  <p className="text-sm text-slate-500">Sep 10-24, 5-8 days</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">New low</span>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-sm text-slate-500">Today&apos;s best</p>
                  <p className="text-4xl font-bold text-slate-950">$284</p>
                </div>
                <div className="flex items-center gap-2 text-emerald-700">
                  <TrendingDown className="h-5 w-5" />
                  <span className="font-semibold">$63 below yesterday</span>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-md bg-sky-50 p-3 text-sm text-sky-900">
                <BellRing className="h-4 w-4" />
                Logged alert ready for email when Resend is configured.
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
      <section className="mx-auto -mt-14 max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {["Generate every valid round trip", "Scan realistic mock fares daily", "Alert only when the deal matters"].map((item) => (
            <div key={item} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <p className="font-semibold text-slate-950">{item}</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">Built around flexible availability windows, durable price history, and deterministic demo behavior.</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
