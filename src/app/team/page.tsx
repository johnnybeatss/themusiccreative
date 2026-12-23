import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import TeamGrid, { type TeamMember } from "@/components/TeamGrid";
import { pageOpenGraph } from "@/lib/pageMetadata";
import PageHead from "@/components/PageHead";
import Link from "next/link";

const TITLE = "Meet The E-Board";
const DESCRIPTION =
  "Meet the E-Board running The Music Creative @ FIU — producers, DJs, marketers, and creatives leading the club.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/team",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/team"),
};

type Member = TeamMember;

async function getMembers(): Promise<Member[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("e_board_members")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Failed to load e-board members:", error.message);
    return [];
  }
  return data ?? [];
}

export default async function TeamPage() {
  const members = await getMembers();

  return (
    <>
      <PageHead title="The E-Board" gear="speaker" gearHeight={240} tilt={5}>
        <p>The people who book the rooms, run the workshops and answer your DMs.</p>
      </PageHead>
      <div className="wrap pb-20">
        {members.length === 0 ? (
          <p className="text-lg text-steel-light">The team page is being updated. Check back soon.</p>
        ) : (
          <TeamGrid members={members} />
        )}
      </div>
      <section className="blue">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-14 sm:py-16">
          <div>
            <h2 className="title-lg">There&apos;s a pass with your name on it</h2>
            <p className="mt-3 text-lg">We&apos;re always looking for people to help run the club.</p>
          </div>
          <Link href="/join-team" className="key key-ivory">
            Apply to join the team
          </Link>
        </div>
      </section>
    </>
  );
}
