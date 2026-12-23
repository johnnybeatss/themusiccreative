"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { createEvent, updateEvent, type EventFormState } from "./actions";
import { isoToZonedDateTimeLocal } from "@/lib/eventTimezone";

const EVENT_TYPES = ["Workshop", "Showcase", "Mixer", "Other"] as const;
const EVENT_STATUSES = ["Not started", "In progress", "Done"] as const;

type Event = {
  id: string;
  name: string;
  date: string;
  location: string | null;
  type: string;
  status: string;
  description: string | null;
  guest_instagram_url: string | null;
  image_url: string | null;
  posh_embed_html: string | null;
};

const initialState: EventFormState = { error: null };

// Same form handles both "add a new event" (no `event` prop, posts to
// createEvent) and "edit an existing one" (posts to updateEvent) — keeps
// the fields/validation/styling in one place instead of two near-duplicates.
export default function EventForm({
  event,
  onDone,
}: {
  event?: Event;
  onDone?: () => void;
}) {
  const action = event ? updateEvent : createEvent;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state === initialState) return; // nothing submitted yet
    if (state.error === null) {
      if (!event) formRef.current?.reset();
      onDone?.();
    }
    // onDone intentionally omitted — including it would re-run this effect
    // whenever the parent re-renders with a new inline function reference.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, event]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="hub-form"
    >
      <h2 className="hub-h2">
        {event ? "Edit event" : "Add an event"}
      </h2>
      {event && <input type="hidden" name="id" value={event.id} />}
      <label className="label">
        <span>Name</span>
        <input
          type="text"
          name="name"
          required
          defaultValue={event?.name}
          className="field"
        />
      </label>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <label className="label">
          <span>Date &amp; time (Eastern)</span>
          <input
            type="datetime-local"
            name="date"
            required
            defaultValue={
              event ? isoToZonedDateTimeLocal(event.date) : undefined
            }
            className="field"
          />
        </label>
        <label className="label">
          <span>Location</span>
          <input
            type="text"
            name="location"
            defaultValue={event?.location ?? ""}
            placeholder="Optional"
            className="field"
          />
        </label>
      </div>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <label className="label">
          <span>Type</span>
          <select
            name="type"
            defaultValue={event?.type ?? "Other"}
            className="field"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          <span>Status</span>
          <select
            name="status"
            defaultValue={event?.status ?? "Not started"}
            className="field"
          >
            {EVENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="label">
        <span>Description (optional)</span>
        <textarea
          name="description"
          rows={4}
          defaultValue={event?.description ?? ""}
          placeholder="Shows on the event's public page"
          className="field"
        />
      </label>
      <label className="label">
        <span>
          Workshop guest&apos;s Instagram (optional)
        </span>
        <input
          type="url"
          name="guest_instagram_url"
          defaultValue={event?.guest_instagram_url ?? ""}
          placeholder="https://instagram.com/handle"
          className="field"
        />
      </label>
      <div>
        <label className="label">
          <span className="font-semibold text-steel-light">
            Posh embed (optional)
          </span>
          <textarea
            name="posh_embed_html"
            rows={3}
            defaultValue={event?.posh_embed_html ?? ""}
            placeholder="Paste the embed code from your Posh event's Settings ⚙️ → Embed panel"
            spellCheck={false}
            className="field font-mono"
          />
        </label>
        <p className="mt-1 text-xs text-steel-light">
          When set, this replaces the native RSVP form on the event&apos;s
          public page with Posh ticket checkout. Leave blank to keep using
          native RSVPs for this event.
        </p>
      </div>

      <div>
        <label className="label">
          <span className="font-semibold text-steel-light">
            Cover image
          </span>
          <span className="ml-1.5 text-steel-light">
            {event ? "(optional — replaces current)" : "(optional)"}
          </span>
          {event?.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.image_url}
              alt=""
              className="mt-2 h-24 w-full object-cover"
            />
          )}
          <input
            type="file"
            name="image"
            accept="image/*"
            className="file"
          />
        </label>
        <p className="mt-1 text-xs text-steel-light">
          The single banner image at the top of the event page. Under 4MB.
        </p>
      </div>

      {event && (
        <p className="text-steel-light">
          Photos and the write-up go on the{" "}
          <Link href={`/eboard/events/${event.id}/recap`} className="link">
            recap page
          </Link>
          .
        </p>
      )}

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      <div className="flex items-center gap-4 pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="key key-sm"
        >
          {isPending ? "Saving..." : event ? "Save changes" : "Add event"}
        </button>
        {event && (
          <button
            type="button"
            onClick={onDone}
            className="act"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
