"use client";

import { useActionState, useEffect, useState } from "react";
import { toggleItem, deleteItem, editItem, type ItemFormState } from "./actions";

type Item = { id: string; text: string; done: boolean };

const initialState: ItemFormState = { error: null };

// One row in a To-Do/Content Ideas checklist (see ItemChecklist.tsx). Split
// out into its own client component so edit-mode state stays local to a
// single item instead of the whole list re-rendering. `editable` is
// owner/admin only — eboard-tier members see a static, non-interactive row.
export default function ReportItemRow({
  item,
  editable,
}: {
  item: Item;
  editable: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, isPending] = useActionState(editItem, initialState);

  // Closes edit mode automatically once the save succeeds — revalidation
  // from the server action already refreshes `item.text` by the time this
  // runs, so there's no stale-text flash.
  useEffect(() => {
    if (state === initialState) return; // nothing submitted yet
    if (state.error === null) setEditing(false);
  }, [state]);

  if (editing && editable) {
    return (
      <li className="row">
        <form action={formAction} className="flex items-center gap-2">
          <input type="hidden" name="id" value={item.id} />
          <input
            type="text"
            name="text"
            required
            defaultValue={item.text}
            autoFocus
            className="field field-sm"
          />
          <button
            type="submit"
            disabled={isPending}
            className="key key-sm shrink-0"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="act shrink-0"
          >
            Cancel
          </button>
        </form>
        {state.error && <p className="mt-1 text-xs text-red-400">{state.error}</p>}
      </li>
    );
  }

  const checkbox = (
    <span
      role="checkbox"
      aria-checked={item.done}
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
        item.done ? "border-gold bg-gold" : "border-steel-light"
      }`}
    >
      {item.done && (
        <span className="text-xs leading-none text-white">✓</span>
      )}
    </span>
  );

  return (
    <li className="row flex items-center gap-3">
      {editable ? (
        <form action={toggleItem} className="flex flex-1 items-center gap-3">
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="done" value={(!item.done).toString()} />
          <button
            type="submit"
            role="checkbox"
            aria-checked={item.done}
            aria-label={item.done ? "Mark as not done" : "Mark as done"}
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
              item.done
                ? "border-gold bg-gold"
                : "border-steel-light hover:border-gold"
            }`}
          >
            {item.done && (
              <span className="text-xs leading-none text-white">✓</span>
            )}
          </button>
          <span
            className={`text-sm ${
              item.done ? "text-steel-light line-through" : "text-ivory"
            }`}
          >
            {item.text}
          </span>
        </form>
      ) : (
        <div className="flex flex-1 items-center gap-3">
          {checkbox}
          <span
            className={`text-sm ${
              item.done ? "text-steel-light line-through" : "text-ivory"
            }`}
          >
            {item.text}
          </span>
        </div>
      )}
      {editable && (
        <>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="act shrink-0"
          >
            Edit
          </button>
          <form
            action={deleteItem}
            onSubmit={(e) => {
              if (!confirm("Remove this item?")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={item.id} />
            <button
              type="submit"
              className="act act-danger shrink-0"
            >
              Delete
            </button>
          </form>
        </>
      )}
    </li>
  );
}
