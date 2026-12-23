"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitTeamApplication, type JoinTeamFormState } from "./actions";
import FormDone from "@/components/FormDone";
import HoneypotFields from "@/components/HoneypotFields";

const initialState: JoinTeamFormState = { error: null };
const inputClass = "field";
const labelClass = "label";

export default function JoinTeamForm() {
  const [state, formAction, isPending] = useActionState(
    submitTeamApplication,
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

  if (justSubmitted) {
    return (
      <FormDone title="Application received.">Thanks for applying. We&apos;ll reach out if it&apos;s a fit.</FormDone>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="paper sheet relative space-y-5"
    >
      <HoneypotFields />
      <label className={labelClass}>
        <span>Your name</span>
        <input type="text" name="full_name" required className={inputClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          <span>Email</span>
          <input type="email" name="email" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>Phone (optional)</span>
          <input type="tel" name="phone" className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        <span>
          What role are you interested in?
        </span>
        <input
          type="text"
          name="role_interest"
          required
          placeholder="e.g. Marketing, Operations, Content"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        <span>
          Why do you want to join the team? (optional)
        </span>
        <textarea name="why_join" rows={4} className={inputClass} />
      </label>
      <label className={labelClass}>
        <span>Resume (PDF)</span>
        <input
          type="file"
          name="resume"
          accept="application/pdf"
          required
          className="file"
        />
        <span className="mt-1.5 block text-sm font-normal text-steel-light">
          PDF only, under 4MB.
        </span>
      </label>
      {state.error && <p role="alert" className="font-medium text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="key"
      >
        {isPending ? "Submitting..." : "Submit application"}
      </button>
    </form>
  );
}
