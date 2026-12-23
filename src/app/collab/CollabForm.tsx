"use client";

import { useActionState } from "react";
import FormDone from "@/components/FormDone";
import HoneypotFields from "@/components/HoneypotFields";
import { COLLAB_ROLES } from "@/lib/collab";
import { submitCollabPost, type CollabFormState } from "./actions";

const inputClass = "field";

export default function CollabForm() {
  const [state, formAction, isPending] = useActionState<CollabFormState, FormData>(
    submitCollabPost,
    { error: null }
  );

  if (state.done) {
    return (
      <FormDone title="Got it.">E-Board will review it and it&apos;ll show up on the board once approved.</FormDone>
    );
  }

  return (
    <form action={formAction} className="paper sheet relative space-y-5">
      <HoneypotFields />
      <h2 className="title-lg">Post a collab</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">
          <span>Name / artist name</span>
          <input name="name" required maxLength={60} className={inputClass} />
        </label>
        <label className="label">
          <span>I&apos;m a...</span>
          <select name="role" required defaultValue="" className={inputClass}>
            <option value="" disabled>
              Pick one
            </option>
            {COLLAB_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="label">
        <span>Looking for</span>
        <input name="looking_for" required maxLength={120} placeholder="e.g. R&B vocalist for a finished beat" className={inputClass} />
      </label>
      <label className="label">
        <span>Details (optional)</span>
        <textarea name="details" rows={3} maxLength={600} placeholder="Vibe, references, timeline..." className={inputClass} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">
          <span>Instagram (how people reach you)</span>
          <input name="instagram" required placeholder="@handle" className={inputClass} />
        </label>
        <label className="label">
          <span>Link to your work (optional)</span>
          <input name="sample_url" type="url" placeholder="https://soundcloud.com/..." className={inputClass} />
        </label>
      </div>
      <p className="text-sm text-steel-light">
        Don&apos;t put your phone number or email in here — people will DM you on Instagram.
      </p>
      {state.error && <p role="alert" className="font-medium text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="key"
      >
        {isPending ? "Posting..." : "Submit for review"}
      </button>
    </form>
  );
}
