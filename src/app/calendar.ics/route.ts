import { createClient } from "@/lib/supabase/server";
import { buildIcs } from "@/lib/ics";

const DAYS_BACK = 120;

// The feed phones subscribe to from /calendar. Everything on the Events page,
// so posting an event there puts it on every subscriber's phone.
export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return new Response("Not set up", { status: 503 });
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, name, description, location, date")
    .gte("date", new Date(Date.now() - DAYS_BACK * 24 * 60 * 60 * 1000).toISOString())
    .order("date");
  // An empty feed would wipe the events off everyone's phone, so an error has
  // to look like an error.
  if (error) {
    console.error("calendar feed failed:", error.message);
    return new Response("Try again soon", { status: 503 });
  }
  return new Response(buildIcs(data ?? [], "The Music Creative @ FIU"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="the-music-creative.ics"',
      "Cache-Control": "public, max-age=900, s-maxage=900",
    },
  });
}
