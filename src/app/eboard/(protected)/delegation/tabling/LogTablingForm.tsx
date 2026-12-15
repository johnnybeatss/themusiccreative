"use client";

import { useActionState, useEffect, useRef } from "react";
import { logTabling, type TablingResult } from "./actions";

const field =
  "mt-1 block w-full rounded-lg border border-navy-800 bg-navy-900 px-3 py-2 text-sm font-normal normal-case tracking-normal text-ivory placeholder:text-steel focus:border-gold focus:outline-none";
const label = "text-xs font-semibold uppercase tracking-wide text-steel-light";

export default function LogTablingForm({
  types,
  members,
  defaultMemberId,
  today,
}: {
  types: { id: string; name: string }[];
  // Present only for owners/admins, who can log for anyone.
  members?: { id: string; name: string }[];
  defaultMemberId: string | null;
  today: string;
}) {
  const [state, action, pending] = useActionState<TablingResult, FormData>(logTabling, { error: null });
  const ref = useRef<HTMLFormElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current && !pending && !state.error) ref.current?.reset();
  }, [pending, state]);

  return (
    <form
      ref={ref}
      action={(fd) => {
        sent.current = true;
        action(fd);
      }}
      className="mt-4 grid gap-3 rounded-[18px] border border-navy-800 bg-navy-950 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
    >
      {members && (
        <label className={label}>
          Who tabled
          <select name="member_id" defaultValue={defaultMemberId ?? ""} required className={field}>
            <option value="" disabled>
              Pick a member
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className={label}>
        Tabling
        <select name="type_id" required defaultValue={types[0]?.id ?? ""} className={field}>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Date
        <input type="date" name="tabled_on" required defaultValue={today} max={today} className={field} />
      </label>
      <label className={label}>
        Event (optional)
        <input name="event_name" maxLength={120} placeholder="e.g. Fall involvement fair" className={field} />
      </label>
      <label className={`${label} sm:col-span-2 lg:col-span-3`}>
        Note (optional)
        <input name="note" maxLength={500} placeholder="What you covered, who came by" className={field} />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-gold-light disabled:opacity-60"
      >
        {pending ? "Logging…" : "Log tabling"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-300 sm:col-span-2 lg:col-span-4">
          {state.error}
        </p>
      )}
    </form>
  );
}
