const WEEKS = 12;
const DAY_MS = 24 * 60 * 60 * 1000;

export function ContributionGrid({ sessionDates }: { sessionDates: Date[] }) {
  const days = new Set(
    sessionDates.map((d) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x.getTime();
    }),
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayOfWeek = today.getDay();
  const endOfWeek = today.getTime() + (6 - dayOfWeek) * DAY_MS;

  const cells: { ts: number; active: boolean }[] = [];
  for (let w = WEEKS - 1; w >= 0; w--) {
    for (let d = 0; d < 7; d++) {
      const ts = endOfWeek - w * 7 * DAY_MS - (6 - d) * DAY_MS;
      cells.push({ ts, active: days.has(ts) });
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-zinc-200 p-4 shadow-sm">
      <div className="text-xs text-zinc-500 mb-3">Last 12 weeks</div>
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: WEEKS }).map((_, w) => (
          <div key={w} className="flex flex-col gap-1">
            {Array.from({ length: 7 }).map((__, d) => {
              const cell = cells[w * 7 + d];
              if (!cell) return null;
              return (
                <div
                  key={d}
                  className={`aspect-square rounded-[3px] ${
                    cell.active ? "bg-emerald-500" : "bg-zinc-100"
                  }`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
