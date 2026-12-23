import type { LeaderboardRow } from "@/lib/checkins";

// Attendance drawn as level meters: one lit segment per event attended,
// scaled down if someone ever passes the meter's length.
const SEGMENTS = 20;

export default function LeaderboardList({ rows }: { rows: LeaderboardRow[] }) {
  const top = Math.max(1, ...rows.map((r) => r.events_attended));
  const per = Math.max(1, top / SEGMENTS);
  const slots = top <= 10 ? 10 : SEGMENTS;

  return (
    <ol className="space-y-5">
      {rows.map((r, i) => {
        const lit = Math.max(1, Math.round(r.events_attended / per));
        const first = r.events_attended === top;
        return (
          <li key={`${r.display_name}-${i}`} className="grid grid-cols-[2.5rem_1fr_auto] items-end gap-x-3 sm:gap-x-5">
            <span className={`font-display text-2xl leading-none sm:text-3xl ${first ? "text-ivory" : "text-steel-light"}`}>{i + 1}</span>
            <div className="min-w-0">
              <p className={`truncate font-semibold ${first ? "text-xl" : "text-lg"}`}>{r.display_name}</p>
              <div aria-hidden className="mt-1.5 flex gap-[3px]">
                {Array.from({ length: slots }, (_, s) => (
                  <span
                    key={s}
                    className={`h-4 flex-1 rounded-[2px] ${s < lit ? (first ? "bg-ivory" : "bg-gold-light") : "bg-navy-900"}`}
                  />
                ))}
              </div>
            </div>
            <p className="w-20 text-right leading-none">
              <span className="font-display text-2xl tabular-nums sm:text-3xl">{r.events_attended}</span>
              <span className="ml-1.5 text-sm text-steel-light">event{r.events_attended === 1 ? "" : "s"}</span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
