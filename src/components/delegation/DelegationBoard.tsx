"use client";

import MemberPhoto from "@/components/hub/MemberPhoto";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition, type KeyboardEvent, type PointerEvent } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { ChevronDown, FileText, Lock, Paperclip, Trash2, UserPlus } from "lucide-react";
import {
  AREA_META,
  TEAM_AREAS,
  formatDueDate,
  type TeamArea,
  KIND_META,
  STATUS_META,
  nextStatus,
  type DelegationRow,
  type DelegationStatus,
} from "@/lib/delegations";

type Result = { error: string | null };

type Props = {
  initialRows: DelegationRow[];
  canEdit: boolean;
  // Server Actions on the real page. Left undefined on the dev preview, where
  // changes stay in the browser and nothing is saved.
  onSaveOrder?: (ids: string[]) => Promise<Result>;
  onSetStatus?: (id: string, status: DelegationStatus) => Promise<Result>;
  onDelete?: (id: string) => Promise<Result>;
  // "I'll take it" on unassigned tasks (members linked to a Team entry).
  onClaim?: (id: string) => Promise<Result>;
  // Form action for editing a task's description and attaching files.
  detailsAction?: (prev: Result, formData: FormData) => Promise<Result>;
  // Shows the "My tasks" filter when the viewer's login is linked.
  showMine?: boolean;
};

type SortMode = "manual" | "assignee" | "status";

const STATUS_RANK: Record<DelegationStatus, number> = { in_progress: 0, not_started: 1, done: 2 };

// canEdit = owner/admin: reorder and change any card. Per-card rights for
// everyone else come from row.canEdit / row.canDelete.
export default function DelegationBoard({ initialRows, canEdit, onSaveOrder, onSetStatus, onDelete, onClaim, detailsAction, showMine }: Props) {
  const [rows, setRows] = useState<Record<string, DelegationRow>>(() =>
    Object.fromEntries(initialRows.map((r) => [r.id, r]))
  );
  const [order, setOrder] = useState<string[]>(() => initialRows.map((r) => r.id));
  const [sort, setSort] = useState<SortMode>("manual");
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [areaFilter, setAreaFilter] = useState<TeamArea | "all">("all");
  const rowCanEdit = (id: string) => canEdit || Boolean(rows[id]?.canEdit);
  const rowCanDelete = (id: string) => canEdit || Boolean(rows[id]?.canDelete);
  const [grabbed, setGrabbed] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const orderBeforeGrab = useRef<string[] | null>(null);
  const handles = useRef<Record<string, HTMLButtonElement | null>>({});
  const latestOrder = useRef(order);
  latestOrder.current = order;
  const lastSaved = useRef(order.join());

  const manual = sort === "manual";
  const reorderable = manual && canEdit && filter === "all" && areaFilter === "all";

  const visible = useMemo(() => {
    const base = order.filter(
      (id) => (filter !== "mine" || rows[id].mine) && (areaFilter === "all" || rows[id].area === areaFilter)
    );
    if (manual) return base;
    const ids = [...base];
    if (sort === "assignee") {
      ids.sort((a, b) =>
        (rows[a].assignee?.name ?? "~").localeCompare(rows[b].assignee?.name ?? "~")
      );
    } else {
      ids.sort((a, b) => STATUS_RANK[rows[a].status] - STATUS_RANK[rows[b].status]);
    }
    return ids;
  }, [areaFilter, filter, manual, order, rows, sort]);

  function persistOrder(next: string[]) {
    if (next.join() === lastSaved.current) return;
    const previous = lastSaved.current;
    lastSaved.current = next.join();
    setError(null);
    if (!onSaveOrder) {
      setSavedAt(Date.now());
      return;
    }
    startTransition(async () => {
      const res = await onSaveOrder(next);
      if (res.error) {
        lastSaved.current = previous;
        setError(`Order not saved: ${res.error}`);
      }
      else setSavedAt(Date.now());
    });
  }

  function move(id: string, delta: number) {
    setOrder((prev) => {
      const i = prev.indexOf(id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      setAnnounce(`${label(id)} moved to position ${j + 1} of ${next.length}.`);
      return next;
    });
    requestAnimationFrame(() => handles.current[id]?.focus());
  }

  function label(id: string) {
    const r = rows[id];
    return r ? `${r.task}${r.assignee ? `, ${r.assignee.name}` : ""}` : "Task";
  }

  function onHandleKey(e: KeyboardEvent<HTMLButtonElement>, id: string) {
    if (!reorderable) return;
    const isToggle = e.key === " " || e.key === "Enter";
    if (grabbed !== id) {
      if (isToggle) {
        e.preventDefault();
        orderBeforeGrab.current = order;
        setGrabbed(id);
        setAnnounce(`Picked up ${label(id)}. Use arrow keys to move, Space to drop, Escape to cancel.`);
      }
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      move(id, e.key === "ArrowUp" ? -1 : 1);
    } else if (isToggle) {
      e.preventDefault();
      setGrabbed(null);
      setAnnounce(`Dropped ${label(id)} at position ${order.indexOf(id) + 1}.`);
      persistOrder(order);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (orderBeforeGrab.current) setOrder(orderBeforeGrab.current);
      setGrabbed(null);
      setAnnounce("Reorder cancelled.");
    }
  }

  function cycleStatus(id: string) {
    if (!rowCanEdit(id)) return;
    const prev = rows[id].status;
    const next = nextStatus(prev);
    setRows((r) => ({ ...r, [id]: { ...r[id], status: next } }));
    setError(null);
    if (!onSetStatus) return;
    startTransition(async () => {
      const res = await onSetStatus(id, next);
      if (res.error) {
        setRows((r) => ({ ...r, [id]: { ...r[id], status: prev } }));
        setError(`Status not saved: ${res.error}`);
      }
    });
  }

  function claim(id: string) {
    if (!onClaim) return;
    setError(null);
    startTransition(async () => {
      const res = await onClaim(id);
      if (res.error) setError(res.error);
    });
  }

  function remove(id: string) {
    if (!rowCanDelete(id)) return;
    if (!window.confirm(`Delete "${rows[id].task}"?`)) return;
    const snapshot = { rows, order };
    setOrder((o) => o.filter((x) => x !== id));
    setError(null);
    if (!onDelete) return;
    startTransition(async () => {
      const res = await onDelete(id);
      if (res.error) {
        setRows(snapshot.rows);
        setOrder(snapshot.order);
        setError(`Not deleted: ${res.error}`);
      }
    });
  }

  const counts = useMemo(() => {
    const c = { done: 0, in_progress: 0, not_started: 0 };
    for (const id of order) c[rows[id].status]++;
    return c;
  }, [order, rows]);

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div role="group" aria-label="Sort tasks" className="flex flex-wrap gap-2">
          {(
            [
              ["manual", "Manual order"],
              ["assignee", "By assignee"],
              ["status", "By status"],
            ] as const
          ).map(([mode, text]) => (
            <button
              key={mode}
              type="button"
              aria-pressed={sort === mode}
              onClick={() => {
                setSort(mode);
                setGrabbed(null);
              }}
              className="pad pad-sm"
            >
              {text}
            </button>
          ))}
        </div>
        {showMine && (
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All tasks"],
                ["mine", "My tasks"],
              ] as const
            ).map(([f, text]) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => {
                  setFilter(f);
                  setGrabbed(null);
                }}
                className="pad pad-sm"
              >
                {text}
              </button>
            ))}
          </div>
        )}
        <div role="group" aria-label="Role" className="flex flex-wrap gap-2">
          {(["all", ...TEAM_AREAS] as const).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={areaFilter === a}
              onClick={() => {
                setAreaFilter(a);
                setGrabbed(null);
              }}
              className="pad pad-sm"
            >
              {a === "all" ? "All roles" : AREA_META[a].label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-xs text-steel-light">
          {(["in_progress", "not_started", "done"] as const).map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${STATUS_META[s].dot}`} aria-hidden />
              {counts[s]} {STATUS_META[s].label.toLowerCase()}
            </span>
          ))}
        </div>
      </div>

      <p id="reorder-help" className="mt-3 text-xs text-steel-light">
        {!canEdit
          ? "Click a status to update tasks that are yours. Take any unassigned task with “I'll take it”. Owners and admins set the priority order."
          : reorderable
            ? "Drag the handle to reorder, or focus it and press Space, then the arrow keys. Click a status to change it."
            : "Switch to All tasks, All roles and Manual order to reorder."}
        {pending && <span className="ml-2 text-accent">Saving…</span>}
        {!pending && savedAt && !error && <span className="ml-2 text-emerald-300">{onSaveOrder ? "Saved." : "Updated (preview, not saved)."}</span>}
      </p>
      {error && (
        <p role="alert" className="mt-2 border-l-4 border-red-400 pl-4 text-red-200">
          {error}
        </p>
      )}
      <p aria-live="assertive" className="sr-only">
        {announce}
      </p>

      {visible.length === 0 ? (
        <p className="mt-8 text-steel-light">
          {filter === "mine"
            ? "Nothing assigned to you right now."
            : areaFilter !== "all"
              ? `No ${AREA_META[areaFilter].label} tasks right now.`
              : "No tasks yet."}
        </p>
      ) : reorderable ? (
        <Reorder.Group
          axis="y"
          values={order}
          onReorder={setOrder}
          className="rows mt-6 flex flex-col"
        >
          {visible.map((id, i) => (
            <DraggableRow
              key={id}
              id={id}
              onDragEnd={() => persistOrder(latestOrder.current)}
              rowProps={{
                row: rows[id],
                position: i,
                total: visible.length,
                reorderable,
                canChange: rowCanEdit(id),
                canDelete: rowCanDelete(id),
                onClaim: onClaim ? () => claim(id) : undefined,
                detailsAction,
                grabbed: grabbed === id,
                onKeyDown: (e) => onHandleKey(e, id),
                registerHandle: (el) => {
                  handles.current[id] = el;
                },
                onStatus: () => cycleStatus(id),
                onDelete: () => remove(id),
              }}
            />
          ))}
        </Reorder.Group>
      ) : (
        <ul className="rows mt-6 flex flex-col">
          {visible.map((id, i) => (
            <li key={id} className="list-none" data-row-id={id}>
              <RowCard
                row={rows[id]}
                position={i}
                total={visible.length}
                reorderable={false}
                canChange={rowCanEdit(id)}
                canDelete={rowCanDelete(id)}
                onClaim={onClaim ? () => claim(id) : undefined}
                detailsAction={detailsAction}
                grabbed={false}
                onKeyDown={() => {}}
                registerHandle={() => {}}
                onStatus={() => cycleStatus(id)}
                onDelete={() => remove(id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type RowProps = {
  row: DelegationRow;
  position: number;
  total: number;
  reorderable: boolean;
  canChange: boolean;
  canDelete: boolean;
  onClaim?: () => void;
  detailsAction?: (prev: Result, formData: FormData) => Promise<Result>;
  grabbed: boolean;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
  registerHandle: (el: HTMLButtonElement | null) => void;
  onStatus: () => void;
  onDelete: () => void;
  onHandlePointerDown?: (e: PointerEvent<HTMLButtonElement>) => void;
};

function DraggableRow({ id, rowProps, onDragEnd }: { id: string; rowProps: RowProps; onDragEnd: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={id}
      as="li"
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragEnd}
      className="relative list-none"
      whileDrag={{ scale: 1.015, zIndex: 20, boxShadow: "0 18px 40px rgba(0,0,0,0.45)" }}
      data-row-id={id}
    >
      <RowCard
        {...rowProps}
        onHandlePointerDown={(e) => {
          e.preventDefault();
          controls.start(e);
        }}
      />
    </Reorder.Item>
  );
}

function RowCard({
  row,
  position,
  total,
  reorderable,
  canChange,
  canDelete,
  onClaim,
  detailsAction,
  grabbed,
  onKeyDown,
  registerHandle,
  onStatus,
  onDelete,
  onHandlePointerDown,
}: RowProps) {
  const s = STATUS_META[row.status];
  const kind = row.kind ? KIND_META[row.kind] : null;
  const [open, setOpen] = useState(false);
  const files = row.files ?? [];
  const name = row.assignee?.name ?? "Unassigned";

  return (
    <div
      className={`group border-b ${grabbed ? "border-accent bg-navy-900" : "border-navy-800 bg-navy-950"}`}
    >
    <div className="flex flex-wrap items-start gap-x-4 gap-y-1 py-4 sm:flex-nowrap sm:items-center sm:gap-5">
      <MemberPhoto url={row.assignee?.photo_url} name={name} className="h-12 w-12 sm:h-16 sm:w-16" />

      <div className="min-w-0 flex-1 basis-3/5">
        <p className="truncate font-medium text-steel-light">
          {name}
          {row.assignee?.role && (
            <span className="ml-2 hidden text-xs font-normal text-steel-light sm:inline">{row.assignee.role}</span>
          )}
        </p>
        {row.assignee?.pair && (
          <p className="text-xs text-steel-light">
            Pair: <span className="text-accent">{row.assignee.pair.name}</span>
          </p>
        )}
        {(kind || row.isPrivate || row.eventName || row.area || row.dueOn) && (
          <p className="mt-1 flex flex-wrap items-center gap-1.5">
            {row.area && row.kind !== "flyer_request" && (
              <span className={`tag ${AREA_META[row.area].badge}`}>
                {AREA_META[row.area].label}
              </span>
            )}
            {row.dueOn && (
              <span className="tag">
                Due {formatDueDate(row.dueOn)}
              </span>
            )}
            {kind && (
              <span className={`tag ${kind.badge}`}>{kind.label}</span>
            )}
            {row.isPrivate && (
              <span className="tag">
                <Lock size={10} aria-hidden /> Private
              </span>
            )}
          </p>
        )}
        <p className="mt-0.5 text-xl font-medium">{row.task}</p>
        {row.details && <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-steel-light">{row.details}</p>}
        {files.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-1.5">
            {files.map((f) =>
              f.url ? (
                <a
                  key={f.id}
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-[12rem] items-center gap-1 truncate rounded-full bg-navy-800 px-3 py-1 text-xs hover:bg-navy-700"
                >
                  {f.isImage ? <Paperclip size={11} aria-hidden /> : <FileText size={11} aria-hidden />}
                  <span className="truncate">{f.name}</span>
                </a>
              ) : null
            )}
          </p>
        )}
        {!row.assignee && onClaim && (
          <button
            type="button"
            onClick={onClaim}
            className="key key-navy key-sm mt-2"
          >
            <UserPlus size={12} aria-hidden /> I&apos;ll take it
          </button>
        )}
        <p className={`mt-0.5 text-xs font-semibold sm:hidden ${s.text}`}>{s.label}</p>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2 max-sm:w-full max-sm:justify-end sm:gap-3">
        {canChange && detailsAction && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={`${open ? "Close" : "Edit"} details: ${row.task}`}
            title="Edit description or add files"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-steel-light transition hover:bg-navy-800 hover:text-ivory"
          >
            <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete task: ${row.task}`}
            className="hidden h-9 w-9 items-center justify-center rounded-lg text-steel-light opacity-0 transition hover:bg-navy-800 hover:text-red-300 focus-visible:opacity-100 group-hover:opacity-100 sm:flex"
          >
            <Trash2 size={16} />
          </button>
        )}
        <button
          type="button"
          onClick={onStatus}
          disabled={!canChange}
          aria-label={`Status: ${s.label}.${canChange ? " Click to change." : ""}`}
          title={canChange ? "Click to change status" : s.label}
          className={`inline-flex items-center gap-2 rounded-full px-2 py-1.5 transition-colors ${
            canChange ? "hover:bg-navy-800" : "cursor-default"
          }`}
        >
          <span className={`hidden text-xs font-semibold sm:inline ${s.text}`}>{s.label}</span>
          <span aria-hidden className={`relative inline-flex h-3 w-3 rounded-full ${s.dot} ${s.glow}`} data-status={row.status}>
            {s.pulse && <span className={`absolute inset-0 rounded-full ${s.dot} opacity-60 motion-safe:animate-ping`} />}
          </span>
        </button>
        <button
          type="button"
          ref={registerHandle}
          onKeyDown={onKeyDown}
          onPointerDown={reorderable ? onHandlePointerDown : undefined}
          aria-disabled={!reorderable}
          aria-pressed={reorderable ? grabbed : undefined}
          aria-describedby="reorder-help"
          aria-label={
            reorderable
              ? `Reorder: ${row.task}. Position ${position + 1} of ${total}.`
              : `Reordering unavailable: ${row.task}.`
          }
          title={reorderable ? "Drag to reorder" : "Owners and admins set the order (All tasks, Manual order)"}
          className={`flex h-10 w-8 touch-none select-none items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
            reorderable
              ? "cursor-grab text-steel-light hover:bg-navy-800 hover:text-ivory active:cursor-grabbing"
              : "cursor-not-allowed text-navy-700"
          }`}
        >
          <svg width="12" height="20" viewBox="0 0 12 20" fill="currentColor" aria-hidden>
            <circle cx="3" cy="4" r="1.7" />
            <circle cx="9" cy="4" r="1.7" />
            <circle cx="3" cy="10" r="1.7" />
            <circle cx="9" cy="10" r="1.7" />
            <circle cx="3" cy="16" r="1.7" />
            <circle cx="9" cy="16" r="1.7" />
          </svg>
        </button>
      </div>
    </div>
    {open && canChange && detailsAction && (
      <DetailsPanel id={row.id} details={row.details ?? ""} action={detailsAction} onDone={() => setOpen(false)} />
    )}
    </div>
  );
}

function DetailsPanel({
  id,
  details,
  action,
  onDone,
}: {
  id: string;
  details: string;
  action: (prev: Result, formData: FormData) => Promise<Result>;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current && !pending && !state.error) onDone();
  }, [pending, state, onDone]);
  return (
    <form
      action={(fd) => {
        sent.current = true;
        formAction(fd);
      }}
      className="hub-form !pt-2"
    >
      <input type="hidden" name="id" value={id} />
      <label className="label">
        Description, links or updates
        <textarea
          name="details"
          defaultValue={details}
          rows={3}
          maxLength={2000}
          placeholder="Add the Drive link, the quote, or what happened."
          className="field"
        />
      </label>
      <label className="label">
        Add files (images or PDFs, up to 15MB each)
        <input
          type="file"
          name="files"
          multiple
          accept="image/*,application/pdf"
          className="file"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-300">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="key key-sm"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onDone} className="pad pad-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}
