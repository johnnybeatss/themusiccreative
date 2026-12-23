import type { Metadata } from "next";
import { checkinWindow, getEventByCheckinCode } from "@/lib/checkins";
import { formatEventDateTime } from "@/lib/eventTimezone";
import CheckinForm from "./CheckinForm";

// Private, per-event link — keep it out of search results.
export const metadata: Metadata = {
  title: "Check In",
  robots: { index: false, follow: false },
};

export default async function CheckinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const event = await getEventByCheckinCode(code);

  let notice: string | null = null;
  if (!event) {
    notice = "This check-in link isn't valid. Ask someone on E-Board for the current QR code.";
  } else {
    const { opens, closes } = checkinWindow(event.date);
    const now = Date.now();
    if (now < opens) notice = `Check-in opens closer to the event (${formatEventDateTime(event.date)}).`;
    else if (now > closes) notice = "Check-in for this event has closed.";
  }

  return (
    <div className="mx-auto max-w-lg px-5 pb-20 pt-10">
      <h1 className="title-xl">Check in</h1>
      {event && <p className="mt-4 text-xl font-semibold">{event.name.trim()}</p>}
      <div className="mt-7">
        {notice || !event ? (
          <p className="text-lg">{notice}</p>
        ) : (
          <CheckinForm code={code} eventName={event.name.trim()} />
        )}
      </div>
    </div>
  );
}
