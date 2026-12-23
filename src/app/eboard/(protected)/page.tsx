import Image from "next/image";
import Link from "next/link";
import Footage from "@/components/Footage";
import { formatEventDateTime, upcomingCutoffIso } from "@/lib/eventTimezone";
import { shortEventName } from "@/lib/flyers";
import { visibleHubGroups } from "@/lib/hubLinks";
import { getEffectiveProfile, canManage, isOwner } from "@/lib/supabase/role";
import { createClient } from "@/lib/supabase/server";
import { getUnreadCountsByHref } from "@/lib/supabase/unreadCounts";

async function getNextEvent(): Promise<{ id: string; name: string; date: string; location: string | null } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, name, date, location")
    .gte("date", upcomingCutoffIso())
    .order("date", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) console.error("Failed to load next event:", error.message);
  return data ?? null;
}

// Recent events with no write-up yet. After six weeks nobody's coming back for
// it, so they stop asking.
const RECAP_DAYS = 42;
async function getMissingRecaps(): Promise<{ id: string; name: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, name")
    .is("recap", null)
    .lt("date", upcomingCutoffIso())
    .gte("date", new Date(Date.now() - RECAP_DAYS * 24 * 60 * 60 * 1000).toISOString())
    .order("date", { ascending: false })
    .limit(3);
  if (error) console.error("Failed to load missing recaps:", error.message);
  return data ?? [];
}

export default async function EboardHomePage() {
  const [profile, unread, next, recaps] = await Promise.all([getEffectiveProfile(), getUnreadCountsByHref(), getNextEvent(), getMissingRecaps()]);
  const role = profile?.role ?? null;
  const manage = canManage(role);
  const groups = visibleHubGroups({ manage, owner: isOwner(role) });
  const waiting = groups.flatMap((g) => g.links).filter((l) => (unread[l.href] ?? 0) > 0);

  return (
    <div>
      <Footage
        radius={260}
        mediaClassName="hub-melt"
        className="flex min-h-[17rem] items-end md:-mt-10 md:min-h-[24rem]"
        media={<Image src="/footage/panel.webp" alt="" fill priority sizes="(min-width: 768px) 75vw, 100vw" className="object-cover object-[50%_35%]" />}
      >
        <h1 className="hub-title relative pb-3 !text-[clamp(3.4rem,8vw,7rem)]">{profile?.displayName ? `Hey, ${profile.displayName}` : "E-Board"}</h1>
      </Footage>

      <div className="mt-8 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        {manage && (
          <section>
            <h2 className="hub-h2">Waiting on you</h2>
            {waiting.length + recaps.length === 0 ? (
              <p className="mt-3 text-steel-light">Nothing new. Every inbox is read.</p>
            ) : (
              <ul className="rows mt-4">
                {waiting.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="row group flex items-baseline gap-5 !py-3">
                      <span className="min-w-12 font-display text-5xl text-accent">{unread[l.href]}</span>
                      <span className="text-xl font-medium group-hover:underline">{l.label}</span>
                    </Link>
                  </li>
                ))}
                {recaps.map((e) => (
                  <li key={e.id}>
                    <Link href={`/eboard/events/${e.id}/recap`} className="row group block !py-3">
                      <span className="block text-xl font-medium group-hover:underline">Add a recap for {shortEventName(e.name)}</span>
                      <span className="block text-steel-light">A few photos and two sentences</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <section>
          <h2 className="hub-h2">Next event</h2>
          {next ? (
            <>
              <p className="mt-3 text-xl font-medium">{next.name}</p>
              <p className="text-steel-light">
                {formatEventDateTime(next.date)}
                {next.location ? `, ${next.location}` : ""}
              </p>
              <Link href="/eboard/events" className="key key-navy key-sm mt-4">
                Open events
              </Link>
            </>
          ) : (
            <>
              <p className="mt-3 text-steel-light">Nothing on the calendar yet.</p>
              <Link href="/eboard/events" className="key key-sm mt-4">
                {manage ? "Add an event" : "Open events"}
              </Link>
            </>
          )}
        </section>
      </div>

      <div className="mt-16 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        {groups.map((g) => (
          <section key={g.label}>
            <h2 className="hub-h2">{g.label}</h2>
            <ul className="rows mt-4">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="row group block !py-3.5">
                    <span className="block text-xl font-medium group-hover:underline">{l.label}</span>
                    <span className="block text-steel-light">{l.about}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
