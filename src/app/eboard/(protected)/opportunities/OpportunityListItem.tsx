"use client";

import { useState } from "react";
import StatusPill from "@/components/StatusPill";
import OpportunityForm from "./OpportunityForm";
import { deleteOpportunity } from "./actions";

type Opportunity = {
  id: string;
  title: string;
  type: string;
  contact_link: string | null;
  status: string;
  image_url: string | null;
  created_at: string;
  deadline: string | null;
};

const STALE_AFTER_DAYS = 60;

function daysOld(createdAt: string) {
  return Math.floor(
    (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );
}

// Compares by calendar date, not exact timestamp — a `date` column parses
// as midnight UTC, and comparing that directly against `Date.now()` would
// mark today's own deadline as already past for anyone west of UTC.
function isPastDeadline(deadline: string) {
  const today = new Date().toISOString().slice(0, 10);
  return deadline < today;
}

export default function OpportunityListItem({
  opportunity,
  editable,
}: {
  opportunity: Opportunity;
  editable: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <OpportunityForm
        opportunity={opportunity}
        onDone={() => setEditing(false)}
      />
    );
  }

  const age = daysOld(opportunity.created_at);
  const deadlinePassed = opportunity.deadline
    ? isPastDeadline(opportunity.deadline)
    : false;
  const isStale = deadlinePassed || (!opportunity.deadline && age >= STALE_AFTER_DAYS);

  return (
    <div className="row">
      <div className="flex items-start gap-3">
        {opportunity.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={opportunity.image_url}
            alt=""
            className="h-14 w-14 shrink-0 object-cover"
          />
        )}
        <div className="flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xl font-medium">{opportunity.title}</p>
            <StatusPill status={opportunity.status} />
          </div>
          <p className="mt-1 text-sm text-steel-light">
            {opportunity.type} · posted {age === 0 ? "today" : `${age}d ago`}
            {opportunity.deadline &&
              ` · deadline ${new Date(
                opportunity.deadline + "T00:00:00"
              ).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`}
            {isStale &&
              (deadlinePassed
                ? " · hidden from public page (deadline passed)"
                : " · hidden from public page (60+ days old)")}
          </p>
          {opportunity.contact_link && (
            <a
              href={opportunity.contact_link}
              target="_blank"
              rel="noreferrer"
              className="link mt-1 inline-block break-all"
            >
              {opportunity.contact_link}
            </a>
          )}
        </div>
      </div>
      {editable && (
        <div className="mt-3 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="act"
          >
            Edit
          </button>
          <form
            action={deleteOpportunity}
            onSubmit={(e) => {
              if (
                !confirm(
                  `Delete "${opportunity.title}"? This can't be undone.`
                )
              ) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={opportunity.id} />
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
