"use client";

import { useActionState, useEffect, useRef } from "react";
import { createQrLink, updateQrDestination, type QrFormState } from "./actions";

export type QrOption = { path: string; label: string };
export type QrOptions = { pages: readonly QrOption[]; events: QrOption[] };

const initialState: QrFormState = { error: null };

function Options({ options }: { options: QrOptions }) {
  return (
    <>
      <optgroup label="Pages">
        {options.pages.map((o) => (
          <option key={o.path} value={o.path}>
            {o.label}
          </option>
        ))}
      </optgroup>
      {options.events.length > 0 && (
        <optgroup label="Events">
          {options.events.map((o) => (
            <option key={o.path} value={o.path}>
              {o.label}
            </option>
          ))}
        </optgroup>
      )}
    </>
  );
}

export function NewQrForm({ options }: { options: QrOptions }) {
  const [state, action, pending] = useActionState(createQrLink, initialState);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state !== initialState && !state.error) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="hub-form">
      <label className="label">
        <span>Where is it going up?</span>
        <input name="label" required maxLength={80} placeholder="Tabling at GC, or SGO camp flyer" className="field" />
      </label>
      <label className="label">
        <span>What should it open?</span>
        <select name="destination" defaultValue="/join" className="field">
          <Options options={options} />
        </select>
      </label>
      {state.error && (
        <p role="alert" className="font-medium text-red-400">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="key">
        {pending ? "Making it..." : "Make the code"}
      </button>
    </form>
  );
}

// Saves as soon as you pick. The printed code stays the same.
export function QrDestination({ id, value, options }: { id: string; value: string; options: QrOptions }) {
  const [state, action, pending] = useActionState(updateQrDestination, initialState);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <label className="label">
        <span className="text-steel-light">Opens</span>
        <select key={value} name="destination" defaultValue={value} disabled={pending} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="field field-sm">
          <Options options={options} />
        </select>
      </label>
      <p role="status" className="mt-1 text-sm text-steel-light">
        {pending ? "Saving..." : state.error ? <span className="text-red-400">{state.error}</span> : state !== initialState ? "Saved. Printed copies open the new page now." : ""}
      </p>
    </form>
  );
}
