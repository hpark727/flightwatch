"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CheckPriceButton({ watchId }: { watchId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function runCheck() {
    setLoading(true);
    setMessage(null);
    const response = await fetch(`/api/watches/${watchId}/check-prices`, { method: "POST" });
    const payload = await response.json();
    setLoading(false);
    setMessage(response.ok ? payload.message : payload.error ?? "Could not check prices.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant="secondary" size="sm" onClick={runCheck} disabled={loading}>
        <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
        {loading ? "Checking" : "Check prices now"}
      </Button>
      {message ? <p className="text-xs text-slate-500">{message}</p> : null}
    </div>
  );
}
