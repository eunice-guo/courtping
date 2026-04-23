import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { HomeMap } from "@/components/HomeMap";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { CheckinWatcher } from "@/components/CheckinWatcher";
import type { Court } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: courtsData } = await supabase
    .from("courts")
    .select("*")
    .order("created_at", { ascending: true });
  const courts: Court[] = courtsData ?? [];

  return (
    <AppShell>
      <header className="px-5 pt-6 pb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">CourtPing</h1>
        <span className="text-2xl">🎾</span>
      </header>

      <HomeMap courts={courts} />

      <section className="px-5 pt-5 space-y-5">
        {courts.length === 0 && (
          <div className="text-center py-8 text-sm text-zinc-500">
            No courts configured yet.
          </div>
        )}

        {courts.map((court) => {
          const directionsUrl = `https://maps.apple.com/?daddr=${court.latitude},${court.longitude}`;
          return (
            <div key={court.id} className="space-y-3">
              <div>
                <h2 className="text-lg font-semibold">{court.name}</h2>
                <p className="text-sm text-zinc-500">{court.address}</p>
              </div>
              <AvailabilityBadge courtId={court.id} />
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full rounded-xl border border-zinc-200 bg-white py-3 text-sm font-medium text-zinc-900 shadow-sm active:scale-[0.99] transition"
              >
                Get directions →
              </a>
            </div>
          );
        })}

        <div className="pt-2 border-t border-zinc-200">
          <CheckinWatcher userId={user.id} courts={courts} />
        </div>

        <p className="text-xs text-zinc-500 leading-relaxed pt-2">
          💡 Walk into a court&apos;s 50m radius — you&apos;ll be checked in
          automatically.
        </p>
      </section>
    </AppShell>
  );
}
