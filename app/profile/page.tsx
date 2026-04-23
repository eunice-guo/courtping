import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { AppShell } from "@/components/AppShell";
import { SignOutButton } from "@/components/SignOutButton";
import { ContributionGrid } from "@/components/ContributionGrid";
import { computeStreak } from "@/lib/encouragement";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: sessions }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("sessions")
      .select("id, started_at, duration_minutes, ended_at")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false }),
  ]);

  const rows = sessions ?? [];
  const totalSessions = rows.length;
  const totalMinutes = rows.reduce(
    (sum, r) => sum + (r.duration_minutes ?? 0),
    0,
  );
  const totalHours = Math.floor(totalMinutes / 60);
  const totalMins = totalMinutes % 60;
  const streak = computeStreak(
    rows.filter((r) => r.started_at).map((r) => new Date(r.started_at)),
  );

  const firstDayOfWeek = (() => {
    const now = new Date();
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay());
    return d;
  })();
  const sessionsThisWeek = rows.filter(
    (r) => new Date(r.started_at) >= firstDayOfWeek,
  ).length;

  const badges: { key: string; emoji: string; label: string; earned: boolean }[] =
    [
      {
        key: "first",
        emoji: "🎾",
        label: "First Serve",
        earned: totalSessions >= 1,
      },
      {
        key: "week",
        emoji: "🔥",
        label: "Week Warrior",
        earned: sessionsThisWeek >= 3,
      },
      {
        key: "early",
        emoji: "⏰",
        label: "Early Bird",
        earned: rows.some((r) => new Date(r.started_at).getHours() < 9),
      },
    ];

  const displayName =
    profile?.display_name ?? user.email?.split("@")[0] ?? "Player";
  const joined = profile?.created_at
    ? format(new Date(profile.created_at), "MMM yyyy")
    : format(new Date(user.created_at), "MMM yyyy");

  const dates = rows
    .filter((r) => r.started_at)
    .map((r) => new Date(r.started_at));

  return (
    <AppShell>
      <header className="px-5 pt-8 pb-6 text-center space-y-1">
        <div className="text-5xl mb-2">👤</div>
        <h1 className="text-lg font-semibold">{displayName}</h1>
        <p className="text-xs text-zinc-500">Joined {joined}</p>
      </header>

      <section className="px-5 grid grid-cols-3 gap-3">
        <StatTile value={totalSessions.toString()} label="sessions" />
        <StatTile value={`${totalHours}h${totalMins ? ` ${totalMins}m` : ""}`} label="total" />
        <StatTile value={`🔥 ${streak}`} label="streak" />
      </section>

      <section className="px-5 pt-5">
        <ContributionGrid sessionDates={dates} />
      </section>

      <section className="px-5 pt-5">
        <h2 className="text-sm font-semibold text-zinc-900 mb-2">Badges</h2>
        <ul className="rounded-2xl bg-white border border-zinc-200 shadow-sm divide-y divide-zinc-100">
          {badges.map((b) => (
            <li
              key={b.key}
              className={`flex items-center gap-3 px-4 py-3 text-sm ${
                b.earned ? "text-zinc-900" : "text-zinc-400"
              }`}
            >
              <span className="text-xl">{b.emoji}</span>
              <span className="font-medium">{b.label}</span>
              {!b.earned && (
                <span className="ml-auto text-xs">locked</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="px-5 pt-6">
        <SignOutButton />
      </section>
    </AppShell>
  );
}

function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-white border border-zinc-200 shadow-sm text-center py-4">
      <div className="text-lg font-bold text-zinc-900">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-zinc-500 mt-1">
        {label}
      </div>
    </div>
  );
}
