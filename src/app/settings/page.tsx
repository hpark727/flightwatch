import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getDemoUser } from "@/lib/demo-user";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getDemoUser();
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-normal text-slate-950">Settings</h1>
      <Card className="mt-6">
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-950">Demo profile</h2>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm text-slate-600">
          <p><span className="font-semibold text-slate-900">Name:</span> {user.name}</p>
          <p><span className="font-semibold text-slate-900">Email:</span> {user.email}</p>
          <p>Email alerts are logged in-app and to the server console unless `RESEND_API_KEY` is configured.</p>
        </CardContent>
      </Card>
    </main>
  );
}
