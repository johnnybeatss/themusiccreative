"use client";

import { useState, useTransition } from "react";
import { castVote } from "./actions";

export default function VoteButton({
  battleId,
  entryId,
  disabled,
}: {
  battleId: string;
  entryId: string;
  disabled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={disabled || pending}
        onClick={() =>
          startTransition(async () => {
            const res = await castVote(battleId, entryId);
            setError(res.error);
          })
        }
        className="key"
      >
        {pending ? "Voting..." : "Vote"}
      </button>
      {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  );
}
