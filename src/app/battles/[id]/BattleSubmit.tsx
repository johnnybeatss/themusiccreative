"use client";

import { useState } from "react";
import FormDone from "@/components/FormDone";
import SubmitTrackForm from "@/components/trackSubmit/SubmitTrackForm";

// Same form as the homepage card — one submission flow for all music.
export default function BattleSubmit({ battleId }: { battleId: string }) {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="max-w-2xl">
        <FormDone title="You're in.">
          Refresh to see your entry, then share this page and get your people to vote.
        </FormDone>
      </div>
    );
  }
  return (
    <div className="max-w-2xl">
      <h2 className="title-lg mb-6">Enter this battle</h2>
      <SubmitTrackForm battleId={battleId} onSubmitted={() => setDone(true)} />
    </div>
  );
}
