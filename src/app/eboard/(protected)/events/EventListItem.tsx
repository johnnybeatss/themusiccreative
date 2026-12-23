"use client";

import { useState } from "react";
import Link from "next/link";
import StatusPill from "@/components/StatusPill";
import EventForm from "./EventForm";
import { deleteEvent } from "./actions";
import { formatEventDateTime } from "@/lib/eventTimezone";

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
  photo_urls: string[];
  posh_embed_html: string | null;
  recap: string | null;
};

export default function EventListItem({
  event,
  editable,
}: {
  event: Event;
  editable: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return <EventForm event={event} onDone={() => setEditing(false)} />;
  }

  const over = new Date(event.date).getTime() < Date.now();

  return (
    <div className="row">
      <div className="flex items-start gap-3">
        {event.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={event.image_url}
            alt=""
            className="h-14 w-14 shrink-0 object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <p className="min-w-0 text-xl font-medium [overflow-wrap:anywhere]">
              {event.name}
              {event.posh_embed_html && (
                <span className="tag ml-2">
                  Posh
                </span>
              )}
              {event.recap && (
                <span className="tag ml-2">
                  Recap
                </span>
              )}
            </p>
            <StatusPill status={event.status} />
          </div>
        </div>
      </div>
      <p className="mt-1 text-sm text-steel-light">
        {formatEventDateTime(event.date)}
        {event.location ? ` · ${event.location}` : ""} · {event.type}
      </p>
      {editable && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4">
          <Link
            href={`/eboard/events/${event.id}/rsvps`}
            className="act"
          >
            View RSVPs
          </Link>
          {over && (
            <Link href={`/eboard/events/${event.id}/recap`} className="act">
              {event.recap || event.photo_urls.length > 0 ? "Edit recap" : "Add recap"}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="act"
          >
            Edit
          </button>
          <form
            action={deleteEvent}
            onSubmit={(e) => {
              if (!confirm(`Delete "${event.name}"? This can't be undone. (Events with RSVPs or check-ins are kept, not deleted.)`)) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={event.id} />
            <button
              type="submit"
              className="act act-danger"
            >
              Delete
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
