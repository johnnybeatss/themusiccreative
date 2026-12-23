"use client";

import { useState } from "react";
import Link from "next/link";
import BattleWeek from "../BattleWeek";
import Bleed from "../Bleed";
import SubmitTrackForm from "./SubmitTrackForm";

// The homepage's way into the weekly Spotlight Battle. The button swaps for
// the real submission form in place.
export default function TrackSubmitSection({
  openBattleId = null,
  weekPosition,
}: {
  // Set when a Spotlight Battle is taking submissions — entries go straight in.
  openBattleId?: string | null;
  // Where we are in the battle week right now, from the server.
  weekPosition: number;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <section id="submit-track" className="pt-12 lg:pt-0">
      <Bleed photo="/footage/stage.webp" alt="A guitarist on stage in purple light" flip>
        <h2 className="title-lg">Every Monday we open a battle. Send something you made</h2>
        {done ? (
          <div role="status" className="mt-8">
            <p className="title-md">Track received.</p>
            <p className="lede mt-3">
              {openBattleId
                ? "You're in this week's battle. Share the link and get your votes in before Friday at 11:59 PM."
                : "E-Board will add it to the next battle."}
            </p>
            <Link href={openBattleId ? `/battles/${openBattleId}` : "/battles"} className="key mt-6">
              See the battle
            </Link>
          </div>
        ) : open ? (
          <div className="mt-8">
            <SubmitTrackForm battleId={openBattleId} onSubmitted={() => setDone(true)} />
          </div>
        ) : (
          <>
            <p className="lede mt-6 text-steel-light">
              A beat, a song, a mix. People listen and vote all week, and Sunday somebody wins.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              {openBattleId ? (
                <button type="button" onClick={() => setOpen(true)} className="key">
                  Submit your music
                </button>
              ) : (
                // Weekend: battles run Mon 12 AM - Fri 11:59 PM, winner Sunday (0042).
                <p className="text-lg font-medium">Submissions open Monday at 12 AM.</p>
              )}
              <Link href={openBattleId ? `/battles/${openBattleId}` : "/battles"} className="link text-lg">
                Listen and vote
              </Link>
            </div>
          </>
        )}
      </Bleed>
      <div className="wrap mt-6 lg:mt-10">
        <h3 className="sr-only">How the week goes</h3>
        <BattleWeek initial={weekPosition} />
      </div>
    </section>
  );
}
