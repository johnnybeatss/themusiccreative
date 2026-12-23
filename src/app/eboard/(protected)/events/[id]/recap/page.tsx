import Link from "next/link";
import { notFound } from "next/navigation";
import { formatEventDateTime } from "@/lib/eventTimezone";
import { createClient } from "@/lib/supabase/server";
import { canManage, getEffectiveRole } from "@/lib/supabase/role";
import RecapEditor from "./RecapEditor";

export default async function RecapPage({ params }: { params: Promise<{ id: string }> }) {
  if (!canManage(await getEffectiveRole())) notFound();
  const { id } = await params;
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("id, name, date, recap, photo_urls").eq("id", id).maybeSingle();
  if (!event) notFound();

  return (
    <div>
      <Link href="/eboard/events/past" className="act">
        &larr; Past events
      </Link>
      <h1 className="hub-title mt-3 break-words">{event.name.trim()}</h1>
      <p className="mt-3 text-steel-light">{formatEventDateTime(event.date)}</p>
      <RecapEditor eventId={event.id} recap={event.recap ?? ""} photos={event.photo_urls ?? []} />
    </div>
  );
}
