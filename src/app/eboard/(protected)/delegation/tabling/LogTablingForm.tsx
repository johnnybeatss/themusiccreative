"use client";

import { useActionState, useEffect, useRef } from "react";
import { logTabling, type TablingResult } from "./actions";

const field =
  "field font-normal";
const label = "label";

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
      className="row mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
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
        className="key key-sm"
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
