export function StreakBanner({
  streakDays,
  minutesThisMonth,
}: {
  streakDays: number;
  minutesThisMonth: number;
}) {
  const h = Math.floor(minutesThisMonth / 60);
  const m = minutesThisMonth % 60;
  return (
    <div className="rounded-2xl bg-white border border-zinc-200 px-4 py-3 shadow-sm">
      <div className="text-sm font-semibold text-zinc-900">
        {streakDays > 0 ? `🔥 ${streakDays}-day streak!` : "Log a session to start a streak"}
      </div>
      <div className="text-xs text-zinc-500 mt-0.5">
        {h}h {m}m this month
      </div>
    </div>
  );
}
