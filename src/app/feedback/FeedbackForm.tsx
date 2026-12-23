"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitFeedback, type FeedbackFormState } from "./actions";
import HoneypotFields from "@/components/HoneypotFields";

const initialState: FeedbackFormState = { error: null };
const CATEGORIES = ["Event idea", "Like", "Dislike", "General"] as const;

export default function FeedbackForm() {
  const [state, formAction, isPending] = useActionState(
    submitFeedback,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    // Nothing submitted yet.
    if (state === initialState) return;
    if (state.error === null) {
      formRef.current?.reset();
      setJustSubmitted(true);
    } else {
      setJustSubmitted(false);
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="paper sheet relative space-y-5"
    >
      <HoneypotFields />
      <label className="label">
        <span>Name (optional)</span>
        <input
          type="text"
          name="name"
          maxLength={60}
          placeholder="Leave blank to stay anonymous"
          className="field"
        />
      </label>
      <label className="label">
        <span>Category</span>
        <select
          name="category"
          defaultValue="General"
          className="field"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        <span>Your message</span>
        <textarea
          name="message"
          required
          rows={5}
          maxLength={2000}
          placeholder="What events do you want to see? What's working, what's not?"
          className="field"
        />
      </label>
      {state.error && <p role="alert" className="font-medium text-red-400">{state.error}</p>}
      {justSubmitted && !state.error && (
        <p role="status" className="font-semibold text-accent">Sent to the E-Board. Thank you.</p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="key"
      >
        {isPending ? "Sending..." : "Send feedback"}
      </button>
    </form>
  );
}
