import Link from "next/link";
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

// Date first, because that's what people scan for. The flyer is a small
// square: many events use the club logo, so it can't carry the row.
export default function EventRow({ event: e, eager }: { event: EventRowData; eager?: boolean }) {
  return (
    <Link
      href={`/events/${e.id}`}
      className="group grid grid-cols-[4.5rem_1fr] items-center gap-x-5 rounded-md bg-navy-900 p-4 transition-colors hover:bg-gold sm:grid-cols-[6.5rem_1fr_8rem] sm:gap-x-8 sm:p-5"
    >
      <p className="text-center leading-none">
        <span className="block text-lg font-semibold text-steel-light group-hover:text-white">{et(e.date, { month: "short" })}</span>
        <span className="font-display mt-1 block text-4xl tabular-nums tracking-tight sm:text-6xl">{et(e.date, { day: "numeric" })}</span>
      </p>
      <div className="min-w-0">
        <h2 className="title-md break-words">{e.name.trim()}</h2>
        <p className="mt-2 text-steel-light group-hover:text-white">{formatEventDateTime(e.date)}</p>
        <p className="text-steel-light group-hover:text-white">
          {e.type}
          {e.location ? ` at ${e.location}` : ""}
        </p>
      </div>
      {e.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          src={e.image_url}
          alt=""
          className="hidden aspect-square w-32 rounded-[4px] object-cover object-top sm:block"
        />
      )}
    </Link>
  );
}
