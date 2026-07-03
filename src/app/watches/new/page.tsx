import { WatchForm } from "@/components/watch-form";

export default function NewWatchPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">New watch</p>
        <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">Create a flexible flight watch</h1>
        <p className="mt-2 max-w-2xl text-slate-500">Set the availability window, trip length, and flight preferences. The backend will generate every valid round-trip date pair.</p>
      </div>
      <WatchForm />
    </main>
  );
}
