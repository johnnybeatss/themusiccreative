"use client";

import { useEffect, useRef, useState } from "react";
import { markFeedbackRead } from "./actions";
import DeleteFeedbackButton from "./DeleteFeedbackButton";

export type Feedback = {
  id: string;
  name: string | null;
  category: string;
  message: string;
  created_at: string;
  read_at: string | null;
};

// Marks itself read the moment it actually scrolls into view — same
// IntersectionObserver pattern as VideoCard's autoplay trigger. Shared
// team-inbox model: once anyone's seen it, it's read for every owner/admin.
export default function FeedbackItem({ feedback }: { feedback: Feedback }) {
  const [read, setRead] = useState(!!feedback.read_at);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (read) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRead(true);
          markFeedbackRead(feedback.id);
          observer.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [read, feedback.id]);

  return (
    <li
      ref={ref}
      className="row"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="tag"
          >
            {feedback.category}
          </span>
          {!read && (
            <span className="tag tag-new">
              New
            </span>
          )}
        </div>
        <DeleteFeedbackButton id={feedback.id} />
      </div>
      <p className="mt-3 max-w-3xl whitespace-pre-wrap">
        {feedback.message}
      </p>
      <p className="mt-2 text-xs text-steel-light">
        {feedback.name || "Anonymous"} ·{" "}
        {new Date(feedback.created_at).toLocaleString()}
      </p>
    </li>
  );
}
