"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitJoinForm, type JoinFormState } from "./actions";
import FormDone from "@/components/FormDone";
import HoneypotFields from "@/components/HoneypotFields";

const YEARS = ["Freshman", "Sophomore", "Junior", "Senior", "Graduate"];
const EXPERIENCE_LENGTHS = [
  "Just starting",
  "1-2 years",
  "3-5 years",
  "5+ years",
];
const CREATIVE_ROLES = [
  "Music Producer",
  "Artist/Vocalist",
  "DJ",
  "Camera person/Videographer",
  "Digital artist",
  "Sound Engineer",
  "Graphic Designer",
  "Songwriter",
];

const initialState: JoinFormState = { error: null };

const inputClass = "field";
const labelClass = "label";

// Same 15 questions as the club's Google Form intake, across the same 3
// sections — kept as one native page instead of an embed so members never
// leave the site. Submits to join_submissions (owner/admin-only reads —
// see supabase/migrations/0014_join_and_dj_inquiries.sql).
export default function JoinForm() {
  const [state, formAction, isPending] = useActionState(
    submitJoinForm,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [showOtherRole, setShowOtherRole] = useState(false);

  useEffect(() => {
    // Nothing submitted yet.
    if (state === initialState) return;
    if (state.error === null) {
      formRef.current?.reset();
      setShowOtherRole(false);
      setJustSubmitted(true);
    } else {
      setJustSubmitted(false);
    }
  }, [state]);

  if (justSubmitted) {
    return (
      <FormDone title="Got it. Talk soon.">We&apos;re emailing you what&apos;s coming up next. Come to that one.</FormDone>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="sheet relative space-y-12"
    >
      <HoneypotFields />
      <div className="space-y-5">
        <h2 className="title-md">
          About you
        </h2>
        <label className={labelClass}>
          <span>First and Last name</span>
          <input
            type="text"
            name="full_name"
            required
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          <span>FIU Email</span>
          <input type="email" name="fiu_email" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>FIU Student ID</span>
          <input type="text" name="student_id" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>Phone number</span>
          <input type="tel" name="phone" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>Major/area of study</span>
          <input type="text" name="major" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>Year at FIU</span>
          <select name="year" required defaultValue="" className={inputClass}>
            <option value="" disabled>
              Select one
            </option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-5">
        <h2 className="title-md">
          What you make
        </h2>
        <fieldset>
          <legend className="label">
            What best describes your creative role(s)? (Check all that apply)
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {CREATIVE_ROLES.map((role) => (
              <label
                key={role}
                className="pad"
              >
                <input
                  type="checkbox"
                  name="creative_roles"
                  value={role}
                  className="sr-only"
                />
                {role}
              </label>
            ))}
            <label className="pad">
              <input
                type="checkbox"
                name="creative_roles"
                value="Other"
                checked={showOtherRole}
                onChange={(e) => setShowOtherRole(e.target.checked)}
                  className="sr-only"
              />
              Other
            </label>
            {showOtherRole && (
              <input
                type="text"
                name="creative_role_other"
                placeholder="Tell us what"
                className={inputClass}
              />
            )}
          </div>
        </fieldset>
        <label className={labelClass}>
          <span>
            How long have you been involved in your craft?
          </span>
          <select
            name="experience_length"
            required
            defaultValue=""
            className={inputClass}
          >
            <option value="" disabled>
              Select one
            </option>
            {EXPERIENCE_LENGTHS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span>
            Any notable achievements (placements, awards, etc?)
          </span>
          <input type="text" name="achievements" className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>
            Drop your social or portfolio link (Instagram, YouTube, SoundCloud,
            etc.)
          </span>
          <input
            type="text"
            name="portfolio_link"
            required
            className={inputClass}
          />
        </label>
      </div>

      <div className="space-y-5">
        <h2 className="title-md">
          What you want out of it
        </h2>
        <label className={labelClass}>
          <span>
            What are you hoping to gain from this club?
          </span>
          <textarea
            name="club_goals"
            required
            rows={3}
            className={inputClass}
          />
        </label>
        <fieldset>
          <legend className="label">
            Are you interested in collaborating with other members?
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {["yes", "no", "maybe"].map((v) => (
              <label
                key={v}
                className="pad capitalize"
              >
                <input type="radio" name="wants_collab" value={v} required className="sr-only" />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">
            Would you be interested in performing, showcasing, or speaking at
            an event in the future?
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {["yes", "no", "maybe"].map((v) => (
              <label
                key={v}
                className="pad capitalize"
              >
                <input
                  type="radio"
                  name="wants_to_perform"
                  value={v}
                  required
                  className="sr-only"
                />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">
            Are you signed to a label or distribution company?
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {["yes", "no"].map((v) => (
              <label
                key={v}
                className="pad capitalize"
              >
                <input
                  type="radio"
                  name="signed_to_label"
                  value={v}
                  required
                  className="sr-only"
                />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={labelClass}>
          <span>
            What kind of events or workshops would you like to see us host?
          </span>
          <textarea name="workshop_ideas" rows={3} className={inputClass} />
        </label>
      </div>

      {state.error && <p role="alert" className="font-medium text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="key"
      >
        {isPending ? "Sending..." : "Join the club"}
      </button>
    </form>
  );
}
