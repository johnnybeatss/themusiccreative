import { createClient } from "@/lib/supabase/server";
import { buildIcs } from "@/lib/ics";

// One event as a calendar file. RSVP emails link here.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !process.env.NEXT_PUBLIC_SUPABASE_URL) return new Response("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("id, name, description, location, date").eq("id", id).maybeSingle();
  if (!event) return new Response("Not found", { status: 404 });
  return new Response(buildIcs([event]), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="tmc-event.ics"', "Cache-Control": "public, max-age=300" },
  });
}
