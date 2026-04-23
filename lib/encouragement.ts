export type EncouragementContext = {
  durationMin: number;
  streakDays: number;
  sessionsThisWeek: number;
  isFirstEver: boolean;
};

export function encouragementFor(ctx: EncouragementContext): string {
  if (ctx.isFirstEver) return "First session logged! 🎾 Welcome to the court.";
  if (ctx.streakDays >= 7)
    return `🔥 ${ctx.streakDays}-day streak — unstoppable.`;
  if (ctx.streakDays >= 3)
    return `Nice consistency! That's ${ctx.streakDays} days in a row.`;
  if (ctx.sessionsThisWeek >= 3)
    return `${ctx.sessionsThisWeek} sessions this week — you're showing up. 💪`;
  if (ctx.durationMin >= 90)
    return "Long session today. That's how progress happens. ✨";
  if (ctx.durationMin >= 60) return "Solid hour in. Good work.";
  return "Another one in the books. 🎾";
}

export function computeStreak(sessionDates: Date[]): number {
  if (sessionDates.length === 0) return 0;
  const days = new Set(
    sessionDates.map((d) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x.getTime();
    }),
  );
  const day = 24 * 60 * 60 * 1000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let streak = 0;
  let cursor = today.getTime();
  if (!days.has(cursor)) cursor -= day;
  while (days.has(cursor)) {
    streak++;
    cursor -= day;
  }
  return streak;
}
