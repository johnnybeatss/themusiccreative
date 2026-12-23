"use client";

import { useState } from "react";
import Link from "next/link";
import SubmitTrackForm from "./SubmitTrackForm";

// The homepage's way into the weekly Spotlight Battle. The button swaps for
// the real submission form in place.
export default function TrackSubmitSection({
  openBattleId = null,
}: {
  // Set when a Spotlight Battle is taking submissions — entries go straight in.
  openBattleId?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <section id="submit-track" className="blue">
      <div className="wrap grid gap-10 py-16 sm:py-24 lg:grid-cols-[7fr_5fr] lg:items-start">
        <div>
          <h2 className="title-lg">Put your music up against everyone else&apos;s</h2>
          <p className="lede mt-6">
            The Spotlight Battle runs Monday to Friday. Send in a beat, a song or a mix, get people to
            vote, and the winner is crowned on Sunday.
          </p>
        </div>

        {done ? (
          <div role="status" className="paper sheet">
            <p className="title-lg">Track received.</p>
            <p className="mt-3 text-lg">
              {openBattleId
                ? "You're in this week's battle. Share the link and get your votes in before Friday at 11:59 PM."
                : "E-Board will add it to the next battle."}
            </p>
            <Link href={openBattleId ? `/battles/${openBattleId}` : "/battles"} className="key mt-6">
              See the battle
            </Link>
          </div>
        ) : open ? (
          <SubmitTrackForm battleId={openBattleId} onSubmitted={() => setDone(true)} />
        ) : (
          <div className="flex flex-wrap items-center gap-4 self-end lg:justify-end">
            {openBattleId ? (
              <button type="button" onClick={() => setOpen(true)} className="key key-ivory">
                Submit your music
              </button>
            ) : (
              // Weekend: battles run Mon 12 AM - Fri 11:59 PM, winner Sunday (0042).
              <p className="text-lg font-semibold">Submissions open Monday at 12 AM.</p>
            )}
            <Link href="/battles" className="key key-navy">
              Listen and vote
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
