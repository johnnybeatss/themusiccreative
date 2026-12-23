"use client";

import { useActionState, useEffect, useRef } from "react";
import { createNote, type NoteFormState } from "./actions";

const initialState: NoteFormState = { error: null };

export default function NoteForm() {
  const [state, formAction, isPending] = useActionState(
    createNote,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state === initialState) return; // nothing submitted yet
    if (state.error === null) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="hub-form"
    >
      <h2 className="hub-h2">
        Add a note
      </h2>
      <label className="label">
        <span>Title</span>
        <input
          type="text"
          name="title"
          required
          className="field"
        />
      </label>
      <label className="label">
        <span>Body</span>
        <textarea
          name="body"
          rows={4}
          className="field"
        />
      </label>
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="key key-sm"
      >
        {isPending ? "Saving..." : "Add note"}
      </button>
    </form>
  );
}
