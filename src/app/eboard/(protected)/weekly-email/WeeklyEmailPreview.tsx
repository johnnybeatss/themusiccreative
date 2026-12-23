"use client";

import { useEffect, useRef, useState } from "react";
import {
  deleteWeeklyEmailDraft,
  markWeeklyEmailDraftReviewed,
  sendWeeklyEmailDraft,
} from "./actions";

export type WeeklyEmailDraft = {
  id: string;
  week_start: string;
  week_end: string;
  resend_broadcast_id: string;
  subject: string;
  html: string;
  event_count: number;
  status: "draft" | "sent";
  reviewed_at: string | null;
  sent_at: string | null;
  created_at: string;
};

// Marks itself reviewed the moment it scrolls into view — same
// IntersectionObserver pattern as TeamApplicationItem/FeedbackItem/etc,
// just applied to a single draft instead of a list of many rows (there's
// only ever one active draft to review at a time).
export default function WeeklyEmailPreview({
  draft,
  latest = false,
}: {
  draft: WeeklyEmailDraft;
  latest?: boolean;
}) {
  const [startOpen] = useState(latest || !draft.reviewed_at);
  const [reviewed, setReviewed] = useState(!!draft.reviewed_at);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reviewed) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReviewed(true);
          markWeeklyEmailDraftReviewed(draft.id);
          observer.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reviewed, draft.id]);

  return (
    <div
      ref={ref}
      className="row"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xl font-medium">{draft.subject}</p>
            {!reviewed && (
              <span className="tag tag-new">
                New
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-steel-light">
            {draft.event_count} event{draft.event_count === 1 ? "" : "s"} ·
            drafted {new Date(draft.created_at).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-5">
          {draft.status === "draft" ? (
            <form
              action={sendWeeklyEmailDraft}
              onSubmit={(e) => {
                if (
                  !confirm(
                    "Send this week's email to every newsletter subscriber? This can't be undone."
                  )
                ) {
                  e.preventDefault();
                }
              }}
            >
              <input type="hidden" name="id" value={draft.id} />
              <button
                type="submit"
                className="key key-sm"
              >
                Send to subscribers
              </button>
            </form>
          ) : (
            <span className="text-steel-light">
              Sent {draft.sent_at ? new Date(draft.sent_at).toLocaleString() : ""}
            </span>
          )}
          <form
            action={deleteWeeklyEmailDraft}
            onSubmit={(e) => {
              const msg =
                draft.status === "sent"
                  ? "Delete this record? It was already sent — this only removes it from this list, not from anyone's inbox."
                  : "Delete this draft? You'll need the cron to re-run (or trigger it manually) to get a new one.";
              if (!confirm(msg)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={draft.id} />
            <input
              type="hidden"
              name="resend_broadcast_id"
              value={draft.resend_broadcast_id}
            />
            <button
              type="submit"
              className="act act-danger"
            >
              Delete
            </button>
          </form>
        </div>
      </div>

      {/* New drafts and the latest one start open; older ones fold away. */}
      <details open={startOpen} className="mt-2">
        <summary className="act">Preview</summary>
        <iframe
          srcDoc={draft.html}
          sandbox=""
          loading="lazy"
          title={`Preview — ${draft.subject}`}
          className="mt-3 h-[34rem] w-full max-w-3xl bg-white"
        />
      </details>
    </div>
  );
}
