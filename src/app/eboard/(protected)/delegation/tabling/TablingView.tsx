import Link from "next/link";
import DelegationTabs from "../DelegationTabs";
import LogTablingForm from "./LogTablingForm";
import { deleteTabling, setQuota, addTablingType, toggleTablingType } from "./actions";
import { semesterLabel } from "./semester";

export type TablingMember = { id: string; name: string; role: string; photo_url: string | null };
export type TablingLog = {
  id: string;
  member_id: string;
  tabled_on: string;
  event_name: string | null;
  note: string | null;
  created_by: string | null;
  typeName: string;
};
export type TablingViewProps = {
  manager: boolean;
  semester: string;
  today: string;
  userId: string | null;
  myMemberId: string | null;
  roster: TablingMember[];
  allTypes: { id: string; name: string; active: boolean }[];
  required: number;
  entries: TablingLog[];
  inquiries: { id: string; requester_name: string; event_type: string }[];
  live?: React.ReactNode;
};

// Layout of the Tabling section. Data comes from page.tsx.
export default function TablingView({
  manager,
  semester,
  today,
  userId,
  myMemberId,
  roster,
  allTypes,
  required,
  entries,
  inquiries,
  live,
}: TablingViewProps) {
  const activeTypes = allTypes.filter((t) => t.active);
  const byMember = new Map<string, TablingLog[]>();
  for (const l of entries) byMember.set(l.member_id, [...(byMember.get(l.member_id) ?? []), l]);
  const mine = myMemberId ? (byMember.get(myMemberId)?.length ?? 0) : 0;
  const metCount = roster.filter((m) => (byMember.get(m.id)?.length ?? 0) >= required).length;

  return (
    <div>
      {live}
      <h1 className="font-display text-3xl tracking-wide text-ivory">DELEGATION</h1>
      <div className="mt-2 h-1 w-16 bg-gold" />
      <p className="mt-4 text-sm text-steel-light">Who owns what, in priority order.</p>
      <DelegationTabs active="tabling" />

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-[18px] border border-navy-800 bg-navy-900 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-steel-light">{semesterLabel(semester)} requirement</p>
          <p className="mt-1 font-display text-3xl tracking-wide text-ivory">
            {required} tabling{required === 1 ? "" : "s"}
          </p>
          {manager ? (
            <form action={setQuota} className="mt-2 flex items-center gap-2">
              <input type="hidden" name="semester" value={semester} />
              <label className="sr-only" htmlFor="required">
                Tablings required this semester
              </label>
              <select
                key={required}
                id="required"
                name="required"
                defaultValue={String(required)}
                className="rounded-lg border border-navy-800 bg-navy-950 px-2 py-1 text-xs text-ivory focus:border-gold focus:outline-none"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} per semester
                  </option>
                ))}
              </select>
              <button type="submit" className="rounded-full border border-navy-700 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-steel-light hover:text-ivory">
                Set
              </button>
            </form>
          ) : (
            <p className="text-xs text-steel-light">Per person on E-Board</p>
          )}
        </div>
        <div className="rounded-[18px] border border-navy-800 bg-navy-900 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-steel-light">You</p>
          <p className="mt-1 font-display text-3xl tracking-wide text-ivory">{myMemberId ? `${mine} of ${required}` : "Not linked"}</p>
          <p className="text-xs text-steel-light">
            {myMemberId ? (mine >= required ? "Done for the semester." : `${required - mine} to go.`) : "An admin can link your login on the Team page."}
          </p>
        </div>
        <div className="rounded-[18px] border border-navy-800 bg-navy-900 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-steel-light">E-Board</p>
          <p className="mt-1 font-display text-3xl tracking-wide text-ivory">
            {metCount} of {roster.length}
          </p>
          <p className="text-xs text-steel-light">have met the requirement</p>
        </div>
      </section>

      {(myMemberId || manager) && activeTypes.length > 0 && (
        <LogTablingForm
          types={activeTypes.map(({ id, name }) => ({ id, name }))}
          members={manager ? roster.map(({ id, name }) => ({ id, name })) : undefined}
          defaultMemberId={myMemberId}
          today={today}
        />
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {roster.map((m) => {
          const list = byMember.get(m.id) ?? [];
          const n = list.length;
          const dot = n >= required ? "bg-emerald-400 shadow-[0_0_10px_3px_rgba(52,211,153,0.55)]" : n > 0 ? "bg-amber-300 shadow-[0_0_10px_3px_rgba(252,211,77,0.55)]" : "bg-slate-400";
          const pct = Math.min(100, Math.round((n / Math.max(required, 1)) * 100));
          return (
            <li key={m.id} className="rounded-[18px] border border-navy-800 bg-navy-900 p-3 sm:p-4">
              <div className="flex items-center gap-3 sm:gap-4">
                {m.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.photo_url} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover object-top" />
                ) : (
                  <div aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-800 font-display text-steel-light">
                    {m.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ivory">
                    {m.name}
                    <span className="ml-2 text-xs font-normal text-steel-light">{m.role}</span>
                  </p>
                  <div className="mt-1.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-navy-800" aria-hidden>
                    <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold uppercase tracking-wide text-steel-light">
                  {n} of {required}
                  <span aria-hidden className={`h-3 w-3 rounded-full ${dot}`} />
                </span>
              </div>
              {list.length > 0 && (
                <ul className="mt-3 flex flex-col gap-1.5 border-t border-navy-800 pt-3">
                  {list.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 text-xs text-steel-light">
                      <span className="w-20 shrink-0 text-ivory">
                        {new Date(`${l.tabled_on}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                      <span className="rounded-full bg-navy-800 px-2 py-0.5 font-semibold uppercase tracking-wide">{l.typeName}</span>
                      <span className="min-w-0 flex-1 truncate">
                        {[l.event_name, l.note].filter(Boolean).join(" · ")}
                      </span>
                      {(manager || l.created_by === userId) && (
                        <form action={deleteTabling}>
                          <input type="hidden" name="id" value={l.id} />
                          <button type="submit" className="rounded px-1.5 py-0.5 text-steel-light hover:text-red-300" aria-label="Remove this tabling">
                            Remove
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {manager && (
        <section className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className="rounded-[18px] border border-navy-800 bg-navy-950 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-steel-light">Tabling types</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {allTypes.map((t) => (
                <li key={t.id}>
                  <form action={toggleTablingType}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="active" value={String(t.active)} />
                    <button
                      type="submit"
                      title={t.active ? "Click to hide from the log form" : "Click to use again"}
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                        t.active ? "bg-gold text-white" : "border border-navy-700 text-steel-light line-through"
                      }`}
                    >
                      {t.name}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <form action={addTablingType} className="mt-3 flex gap-2">
              <label className="sr-only" htmlFor="new-type">
                New tabling type
              </label>
              <input
                id="new-type"
                name="name"
                maxLength={40}
                placeholder="e.g. Songwriting"
                className="min-w-0 flex-1 rounded-lg border border-navy-800 bg-navy-900 px-3 py-1.5 text-sm text-ivory placeholder:text-steel focus:border-gold focus:outline-none"
              />
              <button type="submit" className="rounded-full border border-navy-700 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-steel-light hover:text-ivory">
                Add
              </button>
            </form>
          </div>
          <div className="rounded-[18px] border border-navy-800 bg-navy-950 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-steel-light">Fill-ins from DJ Inquiries</h2>
            {inquiries.length === 0 ? (
              <p className="mt-3 text-sm text-steel-light">No DJ inquiries yet.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1.5 text-sm">
                {inquiries.map((q) => (
                  <li key={q.id} className="flex justify-between gap-3 text-steel-light">
                    <span className="truncate text-ivory">{q.requester_name}</span>
                    <span className="shrink-0 text-xs">{q.event_type}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/eboard/dj-inquiries" className="mt-3 inline-block text-xs text-accent underline">
              Open DJ Inquiries
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
