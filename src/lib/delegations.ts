// Shared between the /eboard/delegation server page, its Server Actions,
// and the client board. No server-only imports here on purpose.

export const DELEGATION_STATUSES = ["not_started", "in_progress", "done"] as const;
export type DelegationStatus = (typeof DELEGATION_STATUSES)[number];

export const DELEGATION_KINDS = ["task", "flyer_request", "event_followup", "meeting"] as const;
export type DelegationKind = (typeof DELEGATION_KINDS)[number];

// Badge shown on cards that aren't plain tasks.
export const KIND_META: Record<DelegationKind, { label: string; badge: string } | null> = {
  task: null,
  flyer_request: { label: "Flyer request", badge: "bg-fuchsia-500/15 text-fuchsia-200" },
  event_followup: { label: "Event follow-up", badge: "bg-sky-500/15 text-sky-200" },
  meeting: { label: "Weekly meeting", badge: "bg-amber-400/15 text-amber-200" },
};

export type DelegationAssignee = {
  id: string;
  name: string;
  role: string;
  photo_url: string | null;
  // Marketing pair: the helping hand who can cover this person's tasks.
  pair?: { id: string; name: string } | null;
};

export type DelegationFile = {
  id: string;
  name: string;
  url: string | null;
  isImage: boolean;
};

export type DelegationRow = {
  id: string;
  task: string;
  // Optional longer description shown under the task title.
  details?: string | null;
  status: DelegationStatus;
  sort_order: number;
  assignee: DelegationAssignee | null;
  kind?: DelegationKind;
  isPrivate?: boolean;
  eventName?: string | null;
  createdByName?: string | null;
  files?: DelegationFile[];
  // What the signed-in viewer may do with this card (RLS enforces the same).
  canEdit?: boolean;
  canDelete?: boolean;
  mine?: boolean;
};

// Dot color, glow, and the text label that always sits next to it (color
// alone is never the only signal).
export const STATUS_META: Record<
  DelegationStatus,
  { label: string; dot: string; glow: string; text: string; pulse: boolean }
> = {
  done: {
    label: "Done",
    dot: "bg-emerald-400",
    glow: "shadow-[0_0_10px_3px_rgba(52,211,153,0.55)]",
    text: "text-emerald-300",
    pulse: false,
  },
  in_progress: {
    label: "In progress",
    dot: "bg-amber-300",
    glow: "shadow-[0_0_10px_3px_rgba(252,211,77,0.55)]",
    text: "text-amber-200",
    pulse: true,
  },
  not_started: {
    label: "Not started",
    dot: "bg-slate-400",
    glow: "shadow-[0_0_8px_2px_rgba(148,163,184,0.35)]",
    text: "text-slate-300",
    pulse: false,
  },
};

export function nextStatus(s: DelegationStatus): DelegationStatus {
  const i = DELEGATION_STATUSES.indexOf(s);
  return DELEGATION_STATUSES[(i + 1) % DELEGATION_STATUSES.length];
}

export function isDelegationStatus(v: unknown): v is DelegationStatus {
  return typeof v === "string" && (DELEGATION_STATUSES as readonly string[]).includes(v);
}
