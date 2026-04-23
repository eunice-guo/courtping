import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { SessionCard } from "@/components/SessionCard";
import { StreakBanner } from "@/components/StreakBanner";
import { computeStreak, encouragementFor } from "@/lib/encouragement";

export default async function CalendarPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: sessionsData }, { data: courtsData }] = await Promise.all([
    supabase
      .from("sessions")
      .select("id, started_at, ended_at, duration_minutes, court_id")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(100),
    supabase.from("courts").select("id, name"),
  ]);

  const rows = sessionsData ?? [];
  const courtById = new Map(
    (courtsData ?? []).map((c) => [c.id, c.name as string]),
  );

  const dates = rows
    .filter((r) => r.started_at)
    .map((r) => new Date(r.started_at as string));
  const streak = computeStreak(dates);

  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const minutesThisMonth = rows
    .filter(
      (r) =>
        r.duration_minutes !== null && new Date(r.started_at) >= firstOfMonth,
    )
    .reduce((sum, r) => sum + (r.duration_minutes ?? 0), 0);

  const sessionsThisWeek = (() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return rows.filter((r) => new Date(r.started_at).getTime() >= weekAgo)
      .length;
  })();

  return (
    <AppShell>
      <header className="px-5 pt-6 pb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Your Practice</h1>
        {streak > 0 && (
          <span className="text-sm font-semibold text-emerald-600">
            🔥 {streak}
          </span>
        )}
      </header>

      <section className="px-5 pb-4">
        <StreakBanner
          streakDays={streak}
          minutesThisMonth={minutesThisMonth}
        />
      </section>

      <section className="px-5 space-y-3">
        {rows.length === 0 && (
          <div className="text-center py-16 text-sm text-zinc-500">
            <div className="text-4xl mb-3">🎾</div>
            No sessions yet. Walk into a court&apos;s radius and we&apos;ll log
            your first one.
          </div>
        )}
        {rows.map((r, i) => {
          const durationMin = r.duration_minutes ?? 0;
          const encouragement = encouragementFor({
            durationMin,
            streakDays: streak,
            sessionsThisWeek,
            isFirstEver: i === rows.length - 1 && rows.length === 1,
          });
          return (
            <SessionCard
              key={r.id}
              startedAt={r.started_at}
              endedAt={r.ended_at}
              durationMin={r.duration_minutes}
              courtName={courtById.get(r.court_id) ?? "Court"}
              encouragement={encouragement}
            />
          );
        })}
      </section>
    </AppShell>
  );
}
