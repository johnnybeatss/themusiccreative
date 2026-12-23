import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import TeamGrid, { type TeamMember } from "@/components/TeamGrid";
import { pageOpenGraph } from "@/lib/pageMetadata";
import PageHead from "@/components/PageHead";
import Link from "next/link";
import Bleed from "@/components/Bleed";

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
      <PageHead photo="/footage/workshop.webp" focus="50% 40%" title="The E-Board" gear="speaker" gearHeight={240} tilt={5}>
        <p>The people who book the rooms, run the workshops and answer your DMs.</p>
      </PageHead>
      <div className="wrap pb-24 pt-6 lg:pb-40">
        {members.length === 0 ? (
          <p className="text-lg text-steel-light">The team page is being updated. Check back soon.</p>
        ) : (
          <TeamGrid members={members} />
        )}
      </div>
      <Bleed photo="/footage/laptop.webp" alt="Two people around a DJ controller at a workshop" focus="50% 5%">
        <h2 className="title-lg">There&apos;s room for one more</h2>
        <p className="lede mt-5 text-steel-light">We&apos;re always looking for people to help run the club.</p>
        <Link href="/join-team" className="key mt-7">
          Apply to join the team
        </Link>
      </Bleed>
    </>
  );
}
