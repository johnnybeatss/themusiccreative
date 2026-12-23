import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/pageMetadata";
import PageHead from "@/components/PageHead";

const TITLE = "Calendar";
const DESCRIPTION =
  "The Music Creative @ FIU's meeting and event calendar — see what's coming up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/calendar",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/calendar"),
};

// Params beyond src/ctz all come from Google's own "Customize" panel
// (Calendar Settings → this calendar → Integrate calendar), not guesswork:
// mode fixes the view, and the show* flags strip out Google's own title
// bar, print icon, and timezone picker — redundant next to our own H1 and
// ctz, and it trims some of the embed's default whitespace/chrome.
const CALENDAR_EMBED_URL =
  "https://calendar.google.com/calendar/embed?src=00dbc40f393f0cabac7795e6c71f353439a58158fdb7c122864f7582ce6cdba8%40group.calendar.google.com&ctz=America%2FNew_York&mode=MONTH&showTitle=0&showPrint=0&showTz=0&showCalendars=0";

export default function CalendarPage() {
  return (
    <>
      <PageHead photo="/footage/mixer.webp" focus="50% 60%" title="Calendar" gear="cd" gearHeight={210}>
        <p>Every meeting and event, in one place.</p>
      </PageHead>
      <div className="wrap pb-20">
        {/* Google renders the grid in its own light theme and can't be
            recolored, so it stays a sheet of white paper. */}
        <div className="overflow-hidden bg-white">
          <iframe
            src={CALENDAR_EMBED_URL}
            className="block h-[640px] w-full border-0"
            title="The Music Creative @ FIU calendar"
          />
        </div>
      </div>
    </>
  );
}
