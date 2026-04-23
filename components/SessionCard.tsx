import { format } from "date-fns";

export type SessionCardProps = {
  startedAt: string;
  endedAt: string | null;
  durationMin: number | null;
  courtName: string;
  encouragement: string;
};

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function SessionCard({
  startedAt,
  endedAt,
  durationMin,
  courtName,
  encouragement,
}: SessionCardProps) {
  const date = new Date(startedAt);
  const dateLine = format(date, "EEE, MMM d · h:mma").toLowerCase().replace(
    /^(\w)/,
    (c) => c.toUpperCase(),
  );
  const active = !endedAt;

  return (
    <article className="rounded-2xl bg-white border border-zinc-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3 text-xs text-zinc-500 border-b border-zinc-100">
        {dateLine}
      </div>
      <div className="px-4 py-5 space-y-3 text-center">
        <div className="flex items-center justify-center gap-2 text-sm text-zinc-700">
          🎾 <span className="font-medium">{courtName}</span>
        </div>
        <div className="text-3xl font-bold tracking-tight text-zinc-900">
          {active
            ? "In progress"
            : durationMin !== null
              ? formatDuration(durationMin)
              : "—"}
        </div>
        <p className="text-sm text-zinc-500 italic">&ldquo;{encouragement}&rdquo;</p>
      </div>
    </article>
  );
}
