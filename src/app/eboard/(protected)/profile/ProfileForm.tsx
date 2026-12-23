"use client";

import { useActionState, useEffect, useState } from "react";
import { updateDisplayName, type ProfileFormState } from "./actions";

const initialState: ProfileFormState = { error: null };

export default function ProfileForm({
  currentName,
}: {
  currentName: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    updateDisplayName,
    initialState
  );
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (state === initialState) return; // nothing submitted yet
    setJustSaved(state.error === null);
  }, [state]);

  return (
    <form
      action={formAction}
      className="hub-form"
    >
      <label className="label">
        <span>Display name</span>
        <input
          id="displayName"
          type="text"
          name="displayName"
          required
          maxLength={60}
          defaultValue={currentName ?? ""}
          placeholder="e.g. Aileen Hernandez"
          className="field"
        />
      </label>
      <p className="text-xs text-steel-light">
        Shown to other E-Board members on things you post, like leadership
        notes.
      </p>
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      {justSaved && !state.error && (
        <p className="text-sm text-accent">Saved.</p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="key key-sm"
      >
        {isPending ? "Saving..." : "Save name"}
      </button>
    </form>
  );
}
