"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_TOTAL_SPOTS } from "@/lib/types";

function statusFor(inUse: number, total: number) {
  const open = total - inUse;
  if (inUse >= total)
    return {
      dot: "🔴",
      label: "Full — check back soon",
      color: "bg-red-50 text-red-700",
      ring: "ring-red-200",
    };
  if (open === 1)
    return {
      dot: "🟡",
      label: "1 spot left",
      color: "bg-amber-50 text-amber-700",
      ring: "ring-amber-200",
    };
  if (inUse <= 1)
    return {
      dot: "🟢",
      label: inUse === 0 ? "Plenty of room" : `${open} spots open`,
      color: "bg-emerald-50 text-emerald-700",
      ring: "ring-emerald-200",
    };
  return {
    dot: "🟢",
    label: `${open} spots open`,
    color: "bg-emerald-50 text-emerald-700",
    ring: "ring-emerald-200",
  };
}

const POLL_MS = 5_000;

export function AvailabilityBadge({
  courtId,
  totalSpots = DEFAULT_TOTAL_SPOTS,
}: {
  courtId: string | null;
  totalSpots?: number;
}) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!courtId) return;
    const supabase = createClient();
    let cancelled = false;

    async function fetchCount() {
      const { count: c, error } = await supabase
        .from("presence")
        .select("user_id", { count: "exact", head: true })
        .eq("court_id", courtId as string);
      if (!cancelled && !error) setCount(c ?? 0);
    }

    fetchCount();
    const pollId = setInterval(fetchCount, POLL_MS);

    const channel = supabase
      .channel(`presence-${courtId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "presence",
          filter: `court_id=eq.${courtId}`,
        },
        () => fetchCount(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [courtId]);

  const inUse = count ?? 0;
  const s = statusFor(inUse, totalSpots);

  return (
    <div
      className={`rounded-2xl px-5 py-4 ${s.color} ring-1 ${s.ring} shadow-sm`}
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl">{s.dot}</span>
        <div>
          <div className="text-lg font-semibold">
            {count === null ? "—" : `${inUse} / ${totalSpots} in use`}
          </div>
          <div className="text-sm opacity-80">{s.label}</div>
        </div>
      </div>
    </div>
  );
}
