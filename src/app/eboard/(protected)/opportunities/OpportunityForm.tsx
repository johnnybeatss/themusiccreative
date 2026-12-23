"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createOpportunity,
  updateOpportunity,
  type OpportunityFormState,
} from "./actions";

const OPPORTUNITY_TYPES = [
  "Gig",
  "Collab",
  "Internship",
  "Showcase",
  "Other",
] as const;
const OPPORTUNITY_STATUSES = ["Not started", "In progress", "Done"] as const;

type Opportunity = {
  id: string;
  title: string;
  type: string;
  contact_link: string | null;
  status: string;
  image_url: string | null;
  created_at: string;
  deadline: string | null;
};

const initialState: OpportunityFormState = { error: null };

// Same "one form, two modes" pattern as EventForm — no `opportunity` prop
// means "add new" (posts to createOpportunity), passing one means "edit"
// (posts to updateOpportunity).
export default function OpportunityForm({
  opportunity,
  onDone,
}: {
  opportunity?: Opportunity;
  onDone?: () => void;
}) {
  const action = opportunity ? updateOpportunity : createOpportunity;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state === initialState) return; // nothing submitted yet
    if (state.error === null) {
      if (!opportunity) formRef.current?.reset();
      onDone?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, opportunity]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="hub-form"
    >
      <h2 className="hub-h2">
        {opportunity ? "Edit opportunity" : "Add an opportunity"}
      </h2>
      {opportunity && (
        <input type="hidden" name="id" value={opportunity.id} />
      )}
      <label className="label">
        <span>Title</span>
        <input
          type="text"
          name="title"
          required
          defaultValue={opportunity?.title}
          placeholder="e.g. Sony Music Latin — Summer Internship"
          className="field"
        />
      </label>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <label className="label">
          <span>Type</span>
          <select
            name="type"
            defaultValue={opportunity?.type ?? "Internship"}
            className="field"
          >
            {OPPORTUNITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          <span>Status</span>
          <select
            name="status"
            defaultValue={opportunity?.status ?? "Not started"}
            className="field"
          >
            {OPPORTUNITY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="label">
        <span>Application link (optional)</span>
        <input
          type="url"
          name="contact_link"
          defaultValue={opportunity?.contact_link ?? ""}
          placeholder="https://..."
          className="field"
        />
      </label>
      <label className="label">
        <span>Deadline (optional)</span>
        <input
          type="date"
          name="deadline"
          defaultValue={opportunity?.deadline ?? ""}
          className="field"
        />
      </label>
      <label className="label">
        <span>
          Cover image{" "}
          {opportunity ? "(optional — replaces current)" : "(optional)"}
        </span>
        {opportunity?.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={opportunity.image_url}
            alt=""
            className="mt-2 h-24 w-full object-cover"
          />
        )}
        <input
          type="file"
          name="image"
          accept="image/*"
          className="file"
        />
      </label>
      <p className="text-xs text-steel-light">
        Under 4MB. If you set a deadline, the posting auto-hides the day
        after it passes. Without one, it auto-hides 60 days after it's
        added instead — delete anytime before that if it fills sooner.
      </p>
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      <div className="flex items-center gap-4 pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="key key-sm"
        >
          {isPending
            ? "Saving..."
            : opportunity
              ? "Save changes"
              : "Add opportunity"}
        </button>
        {opportunity && (
          <button
            type="button"
            onClick={onDone}
            className="act"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
