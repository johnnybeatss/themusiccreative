import Link from "next/link";
import Flyer from "./Flyer";
import { breakable } from "@/lib/breakable";
import { flyerFor } from "@/lib/flyers";
import { formatEventDateTime } from "@/lib/eventTimezone";

export type EventRowData = {
  id: string;
  name: string;
  date: string;
  location: string | null;
  type: string;
  image_url: string | null;
};

const et = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", ...opts });

// Date first, because that's what people scan for, then the whole flyer.
export default function EventRow({ event: e, eager }: { event: EventRowData; eager?: boolean }) {
  const src = flyerFor(e.image_url);
  return (
    <Link href={`/events/${e.id}`} className="group grid grid-cols-[5rem_1fr] items-start gap-x-5 gap-y-5 sm:grid-cols-[9rem_1fr_15rem] sm:gap-x-10">
      <p className="leading-none">
        <span className="block pb-2 text-lg text-accent">{et(e.date, { month: "short" })}</span>
        <span className="font-display block text-6xl leading-[0.9] tabular-nums sm:text-9xl sm:leading-[0.85]">{et(e.date, { day: "numeric" })}</span>
      </p>
      <div className="min-w-0">
        <h2 className="title-lg break-words group-hover:underline group-hover:decoration-2 group-hover:underline-offset-[0.12em]">{breakable(e.name.trim())}</h2>
        <p className="mt-4 text-lg">{formatEventDateTime(e.date)}</p>
        <p className="text-lg text-steel-light">
          {e.type}
          {e.location ? ` at ${e.location}` : ""}
        </p>
      </div>
      {src && <Flyer src={src} eager={eager} className="col-start-2 w-full max-w-60 sm:col-start-3" />}
    </Link>
  );
}
