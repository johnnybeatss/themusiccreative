import type { Metadata } from "next";
import Link from "next/link";
import { Instagram } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { pageOpenGraph } from "@/lib/pageMetadata";
import PageHead from "@/components/PageHead";
import { COLLAB_ROLES, type CollabPost, type CollabRole } from "@/lib/collab";
import CollabForm from "./CollabForm";

const TITLE = "Collab Board";
const DESCRIPTION =
  "Producers, artists, songwriters, and DJs at FIU looking to work together.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/collab" },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/collab"),
};

// RLS already limits the public to approved posts from the last 30 days.
async function getPosts(): Promise<CollabPost[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collab_posts")
    .select("*")
    .not("approved_at", "is", null)
    .order("approved_at", { ascending: false });
  if (error) {
    console.error("Failed to load collab posts:", error.message);
    return [];
  }
  return (data ?? []) as CollabPost[];
}

export default async function CollabPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;
  const active = COLLAB_ROLES.includes(role as CollabRole) ? (role as CollabRole) : null;
  const all = await getPosts();
  const posts = active ? all.filter((p) => p.role === active) : all;

  return (
    <>
      <PageHead photo="/footage/circle.webp" focus="50% 35%" title="Collab board" gear="guitar" gearHeight={290} tilt={12}>
        <p>Say what you make and who you need. Posts stay up for 30 days, and people reach you on Instagram.</p>
      </PageHead>
      <div className="wrap grid gap-x-[6vw] gap-y-16 pb-24 pt-6 lg:grid-cols-[7fr_5fr] lg:items-start">
        <div>
          <nav aria-label="Filter by role" className="flex flex-wrap gap-2">
            {[null, ...COLLAB_ROLES].map((r) => (
              <Link
                key={r ?? "all"}
                href={r ? `/collab?role=${r}` : "/collab"}
                aria-current={active === r ? "page" : undefined}
                className="pad"
              >
                {r ?? "Everyone"}
              </Link>
            ))}
          </nav>
          {posts.length === 0 ? (
            <div className="mt-10">
              <p className="title-lg">
                {active ? `No posts from a ${active.toLowerCase()} right now` : "The board is empty"}
              </p>
              {/* A blank note where the first post will hang. */}
              <a href="#post" className="paper mt-8 grid aspect-square w-full max-w-72 -rotate-2 place-items-center p-6 text-center transition-transform duration-200 hover:rotate-1">
                <span className="marker !text-[2.6rem] text-accent">yours goes here</span>
              </a>
            </div>
          ) : (
            <ul className="mt-10 grid gap-7 sm:grid-cols-2">
              {posts.map((p) => (
                <li key={p.id} className="paper flex flex-col items-start p-6 odd:-rotate-1 even:rotate-1">
                  <h2 className="title-md">{p.looking_for}</h2>
                  <p className="mt-1.5 text-steel-light">
                    {p.name}, {p.role.toLowerCase()}
                  </p>
                  {p.details && <p className="mt-3 whitespace-pre-line">{p.details}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-4 pt-5">
                    <a href={p.instagram_url} target="_blank" rel="noreferrer" className="key key-sm">
                      <Instagram size={16} /> Message them
                    </a>
                    {p.sample_url && (
                      <a href={p.sample_url} target="_blank" rel="noreferrer nofollow ugc" className="link">
                        Hear their work
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div id="post">
          <CollabForm />
        </div>
      </div>
    </>
  );
}
