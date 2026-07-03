"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FastForward } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdvanceSimulationButton() {
  const router = useRouter();
  const [label, setLabel] = useState("Advance demo day");

  async function advance() {
    const response = await fetch("/api/dev/advance-simulation-day", { method: "POST" });
    const payload = await response.json();
    setLabel(`Demo day: ${new Date(payload.simulationDate).toLocaleDateString()}`);
    router.refresh();
  }

  return (
    <Button type="button" variant="ghost" onClick={advance}>
      <FastForward className="h-4 w-4" />
      {label}
    </Button>
  );
}
