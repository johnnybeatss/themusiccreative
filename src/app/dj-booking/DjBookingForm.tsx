"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitDjBooking, type DjBookingFormState } from "./actions";
import FormDone from "@/components/FormDone";
import HoneypotFields from "@/components/HoneypotFields";

const EXPERIENCE_OPTIONS = [
  "Just starting",
  "1-2 years",
  "3-5 years",
  "5+ years",
];

const initialState: DjBookingFormState = { error: null };
const inputClass = "field";
const labelClass = "label";

export default function DjBookingForm() {
  const [state, formAction, isPending] = useActionState(
    submitDjBooking,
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
      <FormDone title="You&apos;re on the list.">Thanks for signing up — we&apos;ll reach out when we&apos;re
          booking a DJ that fits.</FormDone>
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
        <input
          type="text"
          name="requester_name"
          required
          className={inputClass}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          <span>Email</span>
          <input type="email" name="email" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>Phone</span>
          <input type="tel" name="phone" required className={inputClass} />
        </label>
      </div>
      <label className={labelClass}>
        <span>What kind of events do you DJ?</span>
        <input
          type="text"
          name="event_type"
          required
          placeholder="e.g. House parties, formals, club nights"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        <span>
          Link to your page/work (Instagram, SoundCloud, Mixcloud, etc.)
        </span>
        <input
          type="text"
          name="portfolio_link"
          required
          placeholder="e.g. instagram.com/yourhandle"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        <span>How long have you been DJing?</span>
        <select
          name="experience"
          required
          defaultValue=""
          className={inputClass}
        >
          <option value="" disabled>
            Select one
          </option>
          {EXPERIENCE_OPTIONS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        <span>
          Anything else we should know? (optional)
        </span>
        <textarea name="details" rows={4} className={inputClass} />
      </label>
      {state.error && <p role="alert" className="font-medium text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="key"
      >
        {isPending ? "Submitting..." : "Sign up"}
      </button>
    </form>
  );
}
