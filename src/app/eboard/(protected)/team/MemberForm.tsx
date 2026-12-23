"use client";

import { useActionState, useEffect, useRef } from "react";
import { createMember, updateMember, type MemberFormState } from "./actions";
import { TEAM_AREAS, AREA_META } from "@/lib/delegations";

type Member = {
  id: string;
  name: string;
  role: string;
  area?: string | null;
  bio: string | null;
  photo_url: string | null;
  instagram_url: string | null;
  linkedin_url: string | null;
  sort_order: number;
};

const initialState: MemberFormState = { error: null };

// Same form handles both "add a new member" (no `member` prop, posts to
// createMember) and "edit an existing one" (posts to updateMember) — same
// pattern as EventForm.
export default function MemberForm({
  member,
  onDone,
  nextOrder,
}: {
  member?: Member;
  onDone?: () => void;
  // Only used for new members (see TeamAdminPage) — the next open spot at
  // the end of the list, so adding someone doesn't require picking a
  // number at all unless you want to insert them somewhere specific.
  nextOrder?: number;
}) {
  const action = member ? updateMember : createMember;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state === initialState) return; // nothing submitted yet
    if (state.error === null) {
      if (!member) formRef.current?.reset();
      onDone?.();
    }
    // onDone intentionally omitted — see EventForm for why.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, member]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="hub-form"
    >
      <h2 className="hub-h2">
        {member ? "Edit member" : "Add a member"}
      </h2>
      {member && <input type="hidden" name="id" value={member.id} />}
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <label className="label">
          <span>Name</span>
          <input
            type="text"
            name="name"
            required
            defaultValue={member?.name}
            className="field"
          />
        </label>
        <label className="label">
          <span>Role</span>
          <input
            type="text"
            name="role"
            required
            placeholder="e.g. Marketing Director"
            defaultValue={member?.role}
            className="field"
          />
        </label>
      </div>
      <label className="label">
        <span>Team</span>
        <select
          name="area"
          defaultValue={member?.area ?? ""}
          className="field sm:w-64"
        >
          <option value="">No team yet</option>
          {TEAM_AREAS.map((a) => (
            <option key={a} value={a}>
              {AREA_META[a].label}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-xs text-steel-light">
          Decides which tasks they see first on the Delegation board. The title above stays as written.
        </span>
      </label>
      <label className="label">
        <span>Bio (optional)</span>
        <textarea
          name="bio"
          rows={4}
          defaultValue={member?.bio ?? ""}
          className="field"
        />
      </label>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <label className="label">
          <span>Instagram (optional)</span>
          <input
            type="url"
            name="instagram_url"
            placeholder="https://instagram.com/handle"
            defaultValue={member?.instagram_url ?? ""}
            className="field"
          />
        </label>
        <label className="label">
          <span>LinkedIn (optional)</span>
          <input
            type="url"
            name="linkedin_url"
            placeholder="https://linkedin.com/in/handle"
            defaultValue={member?.linkedin_url ?? ""}
            className="field"
          />
        </label>
      </div>
      <label className="label">
        <span>
          Display order (lower shows first)
        </span>
        <input
          type="number"
          name="sort_order"
          defaultValue={member?.sort_order ?? nextOrder ?? 0}
          className="field w-32"
        />
        <span className="mt-1 block text-xs text-steel-light">
          {member
            ? "Change it to move them — everyone in between shifts automatically."
            : "Defaults to the end of the list — set a number to insert them there instead."}
        </span>
      </label>
      <label className="label">
        <span>
          Photo {member ? "(optional — replaces current)" : "(optional)"}
        </span>
        {member?.photo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.photo_url}
            alt=""
            className="mt-2 h-24 w-24 object-cover"
          />
        )}
        <input
          type="file"
          name="photo"
          accept="image/*"
          className="file"
        />
        <span className="mt-1 block text-xs text-steel-light">
          Under 4MB.
        </span>
      </label>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      <div className="flex items-center gap-4 pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="key key-sm"
        >
          {isPending ? "Saving..." : member ? "Save changes" : "Add member"}
        </button>
        {member && (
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
