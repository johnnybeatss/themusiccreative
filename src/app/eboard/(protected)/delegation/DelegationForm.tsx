"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { STATUS_META, DELEGATION_STATUSES, TEAM_AREAS, AREA_META, type TeamArea } from "@/lib/delegations";
import { createDelegation, type DelegationActionResult } from "./actions";

type Member = { id: string; name: string; role: string; area: TeamArea | null };

const field =
  "mt-1 block w-full rounded-lg border border-navy-800 bg-navy-900 px-3 py-2 text-sm font-normal normal-case tracking-normal text-ivory placeholder:text-steel focus:border-gold focus:outline-none";
const label = "text-xs font-semibold uppercase tracking-wide text-steel-light";

// Any E-Board member can add a task (RLS records them as its creator).
export default function DelegationForm({ members }: { members: Member[] }) {
  const [state, action, pending] = useActionState<DelegationActionResult, FormData>(createDelegation, {
    error: null,
  });
  const [kind, setKind] = useState<"task" | "flyer_request">("task");
  const [area, setArea] = useState<TeamArea | "">("");
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);

  useEffect(() => {
    if (submitted.current && !pending && !state.error) {
      formRef.current?.reset();
      setKind("task");
      setArea("");
    }
  }, [pending, state]);

  const flyer = kind === "flyer_request";
  // Flyer requests always belong to Flyers.
  const taskArea: TeamArea | "" = flyer ? "flyers" : area;
  const inArea = taskArea ? members.filter((m) => m.area === taskArea) : [];
  const others = taskArea ? members.filter((m) => m.area !== taskArea) : members;

  return (
    <form
      ref={formRef}
      action={(fd) => {
        submitted.current = true;
        action(fd);
      }}
      className="mt-6 grid gap-3 rounded-[18px] border border-navy-800 bg-navy-950 p-4 md:grid-cols-4 md:items-end"
    >
      <div role="radiogroup" aria-label="Type" className="flex gap-2 md:col-span-4">
        {(
          [
            ["task", "Task"],
            ["flyer_request", "Flyer request"],
          ] as const
        ).map(([k, text]) => (
          <label
            key={k}
            className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition-colors ${
              kind === k ? "border-gold bg-gold text-white" : "border-navy-800 text-steel-light hover:text-ivory"
            }`}
          >
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
            {text}
          </label>
        ))}
      </div>
      <label className={`${label} md:col-span-4`}>
        {flyer ? "What's the flyer for?" : "Task"}
        <input
          name="task"
          required
          maxLength={200}
          placeholder={flyer ? "e.g. Recap flyer for the studio camp" : "What needs to get done?"}
          className={field}
        />
      </label>
      <label className={`${label} md:col-span-4`}>
        {flyer ? "The idea" : "Description (optional)"}
        <textarea
          name="details"
          rows={2}
          maxLength={2000}
          required={flyer}
          placeholder={flyer ? "The idea in a sentence or two. Attach the partner's logo and a photo below." : "Details, links, what done looks like."}
          className={field}
        />
      </label>
      <label className={label}>
        Role
        <select
          name="area"
          value={taskArea}
          disabled={flyer}
          onChange={(e) => setArea(e.target.value as TeamArea | "")}
          className={field}
        >
          <option value="">No role</option>
          {TEAM_AREAS.map((a) => (
            <option key={a} value={a}>
              {AREA_META[a].label}
            </option>
          ))}
        </select>
        {flyer && <input type="hidden" name="area" value="flyers" />}
      </label>
      <label className={label}>
        Due (optional)
        <input type="date" name="due_on" className={field} />
      </label>
      <label className={label}>
        Assignee (one person)
        <select name="assignee_id" defaultValue="" className={field}>
          <option value="">Unassigned</option>
          {inArea.length > 0 && (
            <optgroup label={AREA_META[taskArea as TeamArea].label}>
              {inArea.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </optgroup>
          )}
          {inArea.length > 0 ? (
            <optgroup label="Everyone else">
              {others.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </optgroup>
          ) : (
            others.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.role})
              </option>
            ))
          )}
        </select>
      </label>
      <label className={label}>
        Status
        <select name="status" defaultValue="not_started" className={field}>
          {DELEGATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-gold px-5 py-2.5 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-gold-light disabled:opacity-60"
      >
        {pending ? "Adding…" : flyer ? "Request flyer" : "Add task"}
      </button>
      <label className={`${label} md:col-span-2`}>
        {flyer ? "Logo, photo, inspiration" : "Files (optional)"}
        <input
          type="file"
          name="files"
          multiple
          accept="image/*,application/pdf"
          className="mt-1 block w-full text-sm font-normal normal-case tracking-normal text-steel-light file:mr-3 file:rounded-lg file:border-0 file:bg-navy-800 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-ivory hover:file:bg-navy-700"
        />
      </label>
      <label className="inline-flex items-center gap-2 self-center text-sm text-steel-light">
        <input type="checkbox" name="is_private" className="h-4 w-4 accent-[#2436db]" />
        Private
      </label>
      <p className="text-xs text-steel-light md:col-span-4">
        Whoever you assign gets an email with the task. Private tasks are only visible to you, the assignee and admins. Images or PDFs, up to 15MB each.
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-red-300 md:col-span-4">
          {state.error}
        </p>
      )}
      {!state.error && state.notice && (
        <p role="status" className="text-sm text-steel-light md:col-span-4">
          {state.notice}
        </p>
      )}
    </form>
  );
}
