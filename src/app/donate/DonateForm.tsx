"use client";

import { useActionState, useState } from "react";
import { startDonation, type DonateFormState } from "./actions";
import HoneypotFields from "@/components/HoneypotFields";

const PRESETS = [5, 10, 25, 50];
const initialState: DonateFormState = { error: null };
const inputClass =
  "mt-1 w-full rounded-lg border border-navy-800 bg-navy-950 px-3 py-2 text-sm text-ivory placeholder:text-steel-light/60 transition-colors focus:border-gold focus:outline-none";

export default function DonateForm() {
  const [state, formAction, isPending] = useActionState(startDonation, initialState);
  const [amount, setAmount] = useState("10");

  return (
    <form
      action={formAction}
      className="mt-6 max-w-lg space-y-4 rounded-xl border border-navy-800 bg-navy-900 p-5"
    >
      <HoneypotFields />
      <fieldset>
        <legend className="text-sm text-steel-light">Amount</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {[...PRESETS.map(String), "custom"].map((v) => (
            <label
              key={v}
              className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                amount === v
                  ? "border-gold bg-gold text-white"
                  : "border-navy-800 text-steel-light hover:border-gold hover:text-accent"
              }`}
            >
              <input
                type="radio"
                name="amount"
                value={v}
                checked={amount === v}
                onChange={() => setAmount(v)}
                className="sr-only"
              />
              {v === "custom" ? "Other" : `$${v}`}
            </label>
          ))}
        </div>
        {amount === "custom" && (
          <label className="mt-3 block text-sm">
            <span className="text-steel-light">Amount in dollars</span>
            <input
              type="number"
              name="custom_amount"
              min={1}
              max={1000}
              step="0.01"
              required
              placeholder="20"
              className={inputClass}
            />
          </label>
        )}
      </fieldset>
      <label className="block text-sm">
        <span className="text-steel-light">Name (optional)</span>
        <input type="text" name="name" maxLength={60} placeholder="Leave blank to give anonymously" className={inputClass} />
      </label>
      <label className="block text-sm">
        <span className="text-steel-light">Message (optional)</span>
        <textarea name="message" maxLength={300} rows={3} className={inputClass} />
      </label>
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-gold px-6 py-2.5 text-sm font-semibold uppercase tracking-wide text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isPending ? "Opening checkout…" : "Donate"}
      </button>
      <p className="text-xs text-steel-light">
        Payments are handled securely by Stripe. We never see your card details.
      </p>
    </form>
  );
}
