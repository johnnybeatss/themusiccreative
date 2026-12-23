import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@/lib/supabase/server";
import { eventPicture, shortEventName } from "@/lib/flyers";
import { formatEventDay } from "@/lib/eventTimezone";
import { jpegResponse, renderShareCard } from "@/lib/shareCard";

const MAX_FLYER_BYTES = 12 * 1024 * 1024;

// Only our own files and our own storage, never some other address.
async function loadPicture(event: { image_url: string | null; photo_urls: string[] | null }): Promise<Buffer | null> {
  const src = eventPicture(event);
  if (!src) return null;
  try {
    if (/^\/footage\/[\w-]+\.webp$/.test(src)) return await readFile(join(process.cwd(), "public/footage", src.slice("/footage/".length)));
    const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!storage || new URL(src).origin !== new URL(storage).origin) return null;
    const res = await fetch(src, { signal: AbortSignal.timeout(8000) });
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > MAX_FLYER_BYTES) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (err) {
    console.error("share card: couldn't load the flyer:", err);
    return null;
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !process.env.NEXT_PUBLIC_SUPABASE_URL) return new Response("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("name, date, type, image_url, photo_urls").eq("id", id).maybeSingle();
  if (!event) return new Response("Not found", { status: 404 });

  const card = await renderShareCard({
    photo: event.type === "Showcase" ? "footage/band.webp" : "footage/panel.webp",
    focusY: 0.5,
    title: shortEventName(event.name),
    line: formatEventDay(event.date),
    flyer: await loadPicture(event),
  });
  // The page's link changes when the name, date or flyer does (?v=).
  return jpegResponse(card, "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
}
