import { CalendarPlus } from "lucide-react";
import LinkMenu from "@/components/LinkMenu";
import { eventEnd, googleCalendarUrl, type IcsEvent } from "@/lib/ics";

function outlookUrl(e: IcsEvent): string {
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    startdt: new Date(e.date).toISOString(),
    enddt: eventEnd(e.date).toISOString(),
    subject: e.name.trim(),
    location: e.location ?? "",
    body: e.description ?? "",
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`;
}

export default function AddToCalendarButton({ event }: { event: IcsEvent }) {
  return (
    <LinkMenu
      links={[
        // Apple has no "add event" web link. Its phones and Macs open this file.
        { label: "Apple Calendar", href: `/events/${event.id}/calendar.ics` },
        { label: "Google Calendar", href: googleCalendarUrl(event), newTab: true },
        { label: "Outlook", href: outlookUrl(event), newTab: true },
      ]}
    >
      <CalendarPlus size={16} />
      Add to calendar
    </LinkMenu>
  );
}
