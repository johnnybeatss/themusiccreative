"use client";

import { useEffect, useRef, useState } from "react";
import { markJoinSubmissionRead } from "./actions";
import DeleteSubmissionButton from "./DeleteSubmissionButton";

export type JoinSubmission = {
  id: string;
  full_name: string;
  fiu_email: string;
  student_id: string;
  phone: string;
  major: string;
  year: string;
  creative_roles: string[];
  creative_role_other: string | null;
  experience_length: string;
  achievements: string | null;
  portfolio_link: string;
  club_goals: string;
  wants_collab: string;
  wants_to_perform: string;
  signed_to_label: string;
  workshop_ideas: string | null;
  created_at: string;
  read_at: string | null;
};

// Marks itself read the moment it actually scrolls into view — same
// IntersectionObserver pattern as FeedbackItem. Shared team-inbox model:
// once anyone's seen it, it's read for every owner/admin.
export default function JoinSubmissionItem({
  submission: s,
}: {
  submission: JoinSubmission;
}) {
  const [read, setRead] = useState(!!s.read_at);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (read) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRead(true);
          markJoinSubmissionRead(s.id);
          observer.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [read, s.id]);

  return (
    <li
      ref={ref}
      className="row"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xl font-medium">{s.full_name}</p>
          {!read && (
            <span className="tag tag-new">
              New
            </span>
          )}
        </div>
        <p className="text-xs text-steel-light">
          {new Date(s.created_at).toLocaleString()}
        </p>
      </div>
      <p className="mt-1 text-sm text-steel-light">
        {s.fiu_email} · {s.phone} · {s.major} · {s.year}
      </p>
      <p className="mt-2 text-sm text-ivory">
        {s.creative_roles.join(", ")}
        {s.creative_role_other ? ` (${s.creative_role_other})` : ""} ·{" "}
        {s.experience_length}
      </p>
      <a
        href={
          s.portfolio_link.startsWith("http")
            ? s.portfolio_link
            : `https://${s.portfolio_link}`
        }
        target="_blank"
        rel="noreferrer"
        className="link mt-1 inline-block break-all"
      >
        {s.portfolio_link}
      </a>
      <p className="mt-2 text-sm text-steel-light">
        <span className="text-ivory">Goals:</span> {s.club_goals}
      </p>
      <p className="mt-2 text-xs text-steel-light">
        Collab: {s.wants_collab} · Perform: {s.wants_to_perform} · Signed:{" "}
        {s.signed_to_label}
      </p>
      <div className="mt-3">
        <DeleteSubmissionButton id={s.id} name={s.full_name} />
      </div>
    </li>
  );
}
