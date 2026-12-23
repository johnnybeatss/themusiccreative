import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/pageMetadata";
import { getLeaderboard } from "@/lib/checkins";
import LeaderboardList from "@/components/LeaderboardList";
import PageHead from "@/components/PageHead";

const TITLE = "Leaderboard";
const DESCRIPTION = "Who's shown up the most this school year at The Music Creative @ FIU.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/leaderboard" },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/leaderboard"),
};

// Refresh at most every 5 minutes — plenty for an attendance board.
export const revalidate = 300;

export default async function LeaderboardPage() {
  const rows = await getLeaderboard(25);

  return (
    <>
      <PageHead title="Leaderboard" gear="mic-handheld" gearHeight={270} tilt={22}>
        <p>Events attended this school year. Scan the QR code at any event to check in. Resets every August.</p>
      </PageHead>
      <div className="wrap pb-20">
        {rows.length === 0 ? (
          <p className="text-lg">No check-ins yet this year. First person to scan in takes the top spot.</p>
        ) : (
          <LeaderboardList rows={rows} />
        )}
      </div>
    </>
  );
}
