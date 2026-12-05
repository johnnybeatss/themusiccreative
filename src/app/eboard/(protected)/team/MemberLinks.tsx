"use client";

import { useActionState } from "react";
import { setMemberLinks, type LinkResult } from "./linkActions";

type Member = { id: string; name: string; pair_id: string | null; pair_name?: string | null; profile_id: string | null };
type Login = { id: string; label: string };

const select =
  "w-full rounded-lg border border-navy-800 bg-navy-950 px-2 py-1.5 text-sm text-ivory focus:border-gold focus:outline-none";

// Owner/admin panel: marketing pairs and login links used by Delegation.
export default function MemberLinks({ members, logins }: { members: Member[]; logins: Login[] }) {
  return (
    <section className="mt-6 rounded-xl border border-navy-800 bg-navy-900 p-4">
      <h2 className="font-display text-lg tracking-wide text-ivory">PAIRS AND LOGINS</h2>
      <p className="mt-1 text-sm text-steel-light">
        Each marketing member&apos;s pair is their helping hand on Delegation. Pick someone on the Team page, or type the name of a marketing member who isn&apos;t listed. Linking a login lets that person update their
        own tasks and log their own tablings. Logins show the name people set with &ldquo;Edit name&rdquo; in the sidebar.
      </p>
      <div className="mt-4 hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 px-1 text-xs font-semibold uppercase tracking-wide text-steel-light sm:grid">
        <span>Member</span>
        <span>Pair</span>
        <span>Login</span>
        <span className="w-16" />
      </div>
      <ul className="mt-2 flex flex-col gap-2">
        {members.map((m) => (
          <Row key={m.id} member={m} members={members} logins={logins} />
        ))}
      </ul>
    </section>
  );
}

function Row({ member, members, logins }: { member: Member; members: Member[]; logins: Login[] }) {
  const [state, action, pending] = useActionState<LinkResult, FormData>(setMemberLinks, { error: null });
  return (
    <li>
      <form action={action} className="grid items-center gap-2 rounded-lg border border-navy-800 bg-navy-950/50 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:gap-3">
        <input type="hidden" name="id" value={member.id} />
        <span className="truncate text-sm font-semibold text-ivory">{member.name}</span>
        <label className="text-xs text-steel-light sm:contents">
          <span className="sm:sr-only">Pair</span>
          <select name="pair_id" defaultValue={member.pair_id ?? ""} className={select}>
            <option value="">No pair</option>
            {members
              .filter((o) => o.id !== member.id)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
          </select>
          <input
            name="pair_name"
            defaultValue={member.pair_id ? "" : (member.pair_name ?? "")}
            maxLength={60}
            placeholder="…or a name not on the Team page"
            aria-label={`Pair for ${member.name} who isn't on the Team page`}
            className={`${select} mt-1`}
          />
        </label>
        <label className="text-xs text-steel-light sm:contents">
          <span className="sm:sr-only">Login</span>
          <select name="profile_id" defaultValue={member.profile_id ?? ""} className={select}>
            <option value="">Not linked</option>
            {logins.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="w-16 rounded-full border border-navy-700 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-steel-light hover:text-ivory disabled:opacity-60"
        >
          {pending ? "…" : state.savedId && !state.error ? "Saved" : "Save"}
        </button>
        {state.error && (
          <p role="alert" className="text-xs text-red-300 sm:col-span-4">
            {state.error}
          </p>
        )}
      </form>
    </li>
  );
}
