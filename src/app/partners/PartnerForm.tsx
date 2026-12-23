"use client";

import { useActionState } from "react";
import FormDone from "@/components/FormDone";
import HoneypotFields from "@/components/HoneypotFields";
import { submitPartnerInquiry, type PartnerFormState } from "./actions";
import { PARTNER_KINDS } from "./kinds";

const initialState: PartnerFormState = { error: null };

export default function PartnerForm() {
  // React empties a form after its action runs, even when the answer is "fix
  // this one field". Keeping what was typed here puts it back.
  const [{ result, typed }, action, pending] = useActionState(
    async (_prev: { result: PartnerFormState; typed: FormData | null }, formData: FormData) => ({
      result: await submitPartnerInquiry(initialState, formData),
      typed: formData as FormData | null,
    }),
    { result: initialState, typed: null }
  );
  const was = (key: string) => (typed?.get(key) as string | null) ?? "";

  if (typed && !result.error) {
    return <FormDone title="Got it.">Someone from the E-Board will email you back.</FormDone>;
  }

  return (
    <form action={action} className="sheet relative space-y-6">
      <HoneypotFields />
      <fieldset>
        <legend className="label">You&apos;re...</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {PARTNER_KINDS.map((k) => (
            <label key={k.value} className="pad">
              <input type="radio" name="kind" value={k.value} required defaultChecked={was("kind") === k.value} className="sr-only" />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="label">
          <span>Your name</span>
          <input name="name" autoComplete="name" required maxLength={120} defaultValue={was("name")} className="field" />
        </label>
        <label className="label">
          <span>Who you&apos;re with</span>
          <input name="organization" autoComplete="organization" required maxLength={160} defaultValue={was("organization")} className="field" />
        </label>
        <label className="label">
          <span>Email</span>
          <input type="email" name="email" autoComplete="email" required defaultValue={was("email")} className="field" />
        </label>
        <label className="label">
          <span>Website or Instagram (optional)</span>
          <input name="link" maxLength={500} defaultValue={was("link")} className="field" />
        </label>
      </div>
      <label className="label">
        <span>What do you have in mind?</span>
        <textarea name="message" rows={4} required maxLength={3000} defaultValue={was("message")} placeholder="Dates, how many people you can fit, what you'd want out of it" className="field" />
      </label>
      {result.error && (
        <p role="alert" className="font-medium text-red-400">
          {result.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="key">
        {pending ? "Sending..." : "Send it"}
      </button>
    </form>
  );
}
