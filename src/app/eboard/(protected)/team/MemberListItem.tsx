"use client";

import { useState } from "react";
import { Instagram } from "lucide-react";
import MemberPhoto from "@/components/hub/MemberPhoto";
import MemberForm from "./MemberForm";
import { deleteMember } from "./actions";
import { AREA_META, isTeamArea } from "@/lib/delegations";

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

export default function MemberListItem({
  member,
  editable,
  orderIsDuplicate = false,
}: {
  member: Member;
  editable: boolean;
  orderIsDuplicate?: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (editing && editable) {
    return <MemberForm member={member} onDone={() => setEditing(false)} />;
  }

  return (
    <div className="row flex flex-wrap items-center gap-x-5 gap-y-2">
      <MemberPhoto url={member.photo_url} name={member.name} />
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-xl font-medium">{member.name}</p>
        <p className="text-xs text-steel-light">
          {member.role}
          {isTeamArea(member.area) && (
            <span className={`tag ml-2 ${AREA_META[member.area].badge}`}>
              {AREA_META[member.area].label}
            </span>
          )}
        </p>
      </div>
      {/* Lets an admin see every member's display order at a glance instead
          of opening each edit form one at a time — flags in red when
          another member shares the same value (see orderCounts in
          page.tsx), since that's an easy-to-miss accident, not a crash. */}
      {editable && (
        <span
          title={
            orderIsDuplicate
              ? "Another member also has this order value"
              : "Display order"
          }
          className={`tag shrink-0 ${
            orderIsDuplicate
              ? "bg-red-500/15 text-red-400"
              : ""
          }`}
        >
          #{member.sort_order}
        </span>
      )}
      {/* Visible to everyone (view-only eboard members included) — the
          point is letting the whole team connect with each other. */}
      {member.instagram_url && (
        <a
          href={member.instagram_url}
          target="_blank"
          rel="noreferrer"
          aria-label={`${member.name} on Instagram`}
          className="text-steel-light transition-colors hover:text-accent"
        >
          <Instagram size={18} />
        </a>
      )}
      {editable && (
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="act"
          >
            Edit
          </button>
          <form
            action={deleteMember}
            onSubmit={(e) => {
              if (!confirm(`Remove ${member.name} from the team page?`)) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={member.id} />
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
