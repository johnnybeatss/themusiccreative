"use client";

import { useState } from "react";
import Link from "next/link";
import Bleed from "../Bleed";
import SubmitTrackForm from "./SubmitTrackForm";

// The homepage's way to send in music. The button swaps for the real form in
// place, and it lands in the hub's Track Submissions inbox.
export default function TrackSubmitSection() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <section id="submit-track" className="pt-12 lg:pt-0">
      <Bleed photo="/footage/stage.webp" alt="A guitarist on stage in purple light" flip>
        <h2 className="title-lg">Made something? Send it to us</h2>
        {done ? (
          <div role="status" className="mt-8">
            <p className="title-md">Track received.</p>
            <p className="lede mt-3">It&apos;s in the E-Board&apos;s inbox. See you at the next event.</p>
            <Link href="/events" className="key mt-6">
              See events
            </Link>
          </div>
        ) : open ? (
          <div className="mt-8">
            <SubmitTrackForm onSubmitted={() => setDone(true)} />
          </div>
        ) : (
          <>
            <p className="lede mt-6 text-steel-light">
              A beat, a song, a mix. It goes straight to the E-Board.
            </p>
            <button type="button" onClick={() => setOpen(true)} className="key mt-7">
              Send your music
            </button>
          </>
        )}
      </Bleed>
    </section>
  );
}
