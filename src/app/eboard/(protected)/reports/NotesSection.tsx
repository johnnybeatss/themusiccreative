"use client";

import { useActionState, useEffect, useRef } from "react";
import { addNote, deleteNote, type NoteFormState } from "./actions";

type Note = {
  id: string;
  body: string;
  is_priority: boolean;
  created_at: string;
  author: { display_name: string | null } | null;
};

const initialState: NoteFormState = { error: null };

// Owner/admin-only add + delete (RLS-enforced, `editable` just controls
// what's rendered) — everyone else on E-board can view. Priority notes get
// a star and sort to the top (see data.ts's getNotes query).
export default function NotesSection({
  reportId,
  notes,
  editable,
}: {
  reportId: string;
  notes: Note[];
  editable: boolean;
}) {
  const [state, formAction, isPending] = useActionState(addNote, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state === initialState) return; // nothing submitted yet
    if (state.error === null) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <div className="mt-3">
      {notes.length === 0 ? (
        <p className="text-sm text-steel-light">No notes yet.</p>
      ) : (
        <ul className="rows">
          {notes.map((n) => (
            <li
              key={n.id}
              className="row"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {n.is_priority && (
                    <span className="tag tag-new">
                      Priority
                    </span>
                  )}
                  <p className="text-xs text-steel-light">
                    {n.author?.display_name || "E-Board"} ·{" "}
                    {new Date(n.created_at).toLocaleDateString()}
                  </p>
                </div>
                {editable && (
                  <form
                    action={deleteNote}
                    onSubmit={(e) => {
                      if (!confirm("Delete this note?")) e.preventDefault();
                    }}
                  >
                    <input type="hidden" name="id" value={n.id} />
                    <button
                      type="submit"
                      className="act act-danger"
                    >
                      Delete
                    </button>
                  </form>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-ivory">
                {n.body}
              </p>
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <form
          ref={formRef}
          action={formAction}
          className="hub-form"
        >
          <input type="hidden" name="report_id" value={reportId} />
          <textarea
            name="body"
            required
            rows={3}
            placeholder="Note for the team..."
            className="field"
          />
          <label className="flex items-center gap-2 text-sm text-steel-light">
            <input
              type="checkbox"
              name="is_priority"
              value="true"
              className="h-5 w-5 accent-gold"
            />
            Mark as priority
          </label>
          {state.error && <p className="text-sm text-red-400">{state.error}</p>}
          <button
            type="submit"
            disabled={isPending}
            className="key key-sm"
          >
            {isPending ? "Adding..." : "Add note"}
          </button>
        </form>
      )}
    </div>
  );
}
