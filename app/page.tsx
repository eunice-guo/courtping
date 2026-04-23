import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { HomeMap } from "@/components/HomeMap";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { CheckinWatcher } from "@/components/CheckinWatcher";
import { MURRAY_PARK } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: courtRow } = await supabase
    .from("courts")
    .select("id")
    .limit(1)
    .maybeSingle();
  const courtId: string | null = courtRow?.id ?? null;

  const directionsUrl = `https://maps.apple.com/?daddr=${MURRAY_PARK.latitude},${MURRAY_PARK.longitude}`;

  return (
    <AppShell>
      <header className="px-5 pt-6 pb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">CourtPing</h1>
        <span className="text-2xl">🎾</span>
      </header>

      <HomeMap liveUsers={0} />

      <section className="px-5 pt-5 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">{MURRAY_PARK.name}</h2>
          <p className="text-sm text-zinc-500">{MURRAY_PARK.address}</p>
        </div>

        <AvailabilityBadge courtId={courtId} />

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center w-full rounded-xl border border-zinc-200 bg-white py-3 text-sm font-medium text-zinc-900 shadow-sm active:scale-[0.99] transition"
        >
          Get directions →
        </a>

        <CheckinWatcher userId={user.id} />

        <p className="text-xs text-zinc-500 leading-relaxed pt-2">
          💡 Just show up — you&apos;ll be checked in automatically after{" "}
          {MURRAY_PARK.dwell_minutes} min on court.
        </p>
      </section>
    </AppShell>
  );
}
