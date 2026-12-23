"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitRsvp, type RsvpFormState } from "./actions";
import FormDone from "@/components/FormDone";
import HoneypotFields from "@/components/HoneypotFields";

const initialState: RsvpFormState = { error: null };
const inputClass = "field";
const labelClass = "label";

export default function RsvpForm({ eventId }: { eventId: string }) {
  const [state, formAction, isPending] = useActionState(
    submitRsvp,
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
      <FormDone title="You&apos;re in.">We&apos;re emailing you the details. DM us on Instagram if anything changes.</FormDone>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="sheet relative space-y-5"
    >
      <HoneypotFields />
      <input type="hidden" name="event_id" value={eventId} />
      <h2 className="title-lg">RSVP</h2>
      <label className={labelClass}>
        <span>Your name</span>
        <input type="text" name="name" required className={inputClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          <span>Email</span>
          <input type="email" name="email" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>Bringing anyone? (optional)</span>
          <input
            type="text"
            name="guest_count"
            placeholder="e.g. +1"
            className={inputClass}
          />
        </label>
      </div>
      <label className={labelClass}>
        <span>Anything else? (optional)</span>
        <textarea name="notes" rows={3} className={inputClass} />
      </label>
      {state.error && <p role="alert" className="font-medium text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="key"
      >
        {isPending ? "Submitting..." : "RSVP"}
      </button>
    </form>
  );
}
