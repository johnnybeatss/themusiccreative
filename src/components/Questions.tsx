import Link from "next/link";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";

const QA: [string, ReactNode][] = [
  ["I've never made music. Can I still come?", "Yes. Plenty of what we do is teaching people their first time. Just starting out is fine."],
  [
    "I don't make beats. Is there a place for me?",
    "Artists, DJs, songwriters, engineers, managers, photographers. If you work around music or want to, come.",
  ],
  [
    "How do I join?",
    <>
      <Link href="/join" className="link">
        Fill out the form
      </Link>
      . It takes less than five minutes and we&apos;ll be in touch.
    </>,
  ],
  [
    "How do I find out about events?",
    <>
      The{" "}
      <Link href="/calendar" className="link">
        calendar
      </Link>{" "}
      has every date. The weekly email at the bottom of this page and our Instagram have the rest.
    </>,
  ],
  [
    "Can I DJ one of your events?",
    <>
      We book from a running list.{" "}
      <Link href="/dj-booking" className="link">
        Put your name on it
      </Link>{" "}
      and we&apos;ll call when a night fits.
    </>,
  ],
  [
    "Can I send you my music?",
    <>
      Yes.{" "}
      <Link href="/#submit-track" className="link">
        Upload it here
      </Link>
      . A beat, a song or a mix all work.
    </>,
  ],
];

export default function Questions() {
  return (
    <div>
      {QA.map(([q, a]) => (
        <details key={q} name="questions" className="group">
          <summary className="flex list-none items-start justify-between gap-6 py-3.5 text-xl font-medium hover:text-accent [&::-webkit-details-marker]:hidden">
            {q}
            <Plus size={22} aria-hidden className="mt-1 shrink-0 text-accent transition-transform duration-200 group-open:rotate-45" />
          </summary>
          <p className="lede pb-6 pr-12 text-steel-light">{a}</p>
        </details>
      ))}
    </div>
  );
}
