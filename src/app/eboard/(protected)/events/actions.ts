"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMyRole, canManage } from "@/lib/supabase/role";
import { uploadContentImage } from "@/lib/supabase/uploadContentImage";
import { poshEventUrl } from "@/lib/posh";
import { zonedDateTimeToUtcIso, EVENT_TIMEZONE } from "@/lib/eventTimezone";

export type EventFormState = { error: string | null };

const EVENT_TYPES = ["Workshop", "Showcase", "Mixer", "Other"] as const;
const EVENT_STATUSES = ["Not started", "In progress", "Done"] as const;

// RLS on `events` already restricts INSERT/UPDATE/DELETE to authenticated
// users and allows public SELECT (see supabase/migrations/0001_init.sql,
// the "authenticated can write events" policy covers all four operations).
// The auth.getUser() checks below are a friendlier first line of defense
// (clear error message) — RLS is still what actually enforces it.

function parseEventForm(formData: FormData) {
  const name = formData.get("name") as string;
  const rawDate = formData.get("date") as string;
  const location = ((formData.get("location") as string) || "").trim() || null;
  const type = formData.get("type") as string;
  const status = formData.get("status") as string;
  const description =
    ((formData.get("description") as string) || "").trim() || null;
  const guestInstagramUrl =
    ((formData.get("guest_instagram_url") as string) || "").trim() || null;
  // A Posh link or Posh's embed code, which becomes a button (src/lib/posh.ts).
  // Anything else is stored and rendered verbatim, no parsing. Only owner/admin can
  // reach this form (canManage() below), so it's trusted markup, not
  // public input. See supabase/migrations/0031_posh_embed.sql.
  const poshEmbedHtml =
    ((formData.get("posh_embed_html") as string) || "").trim() || null;
  // The organizer link looks right but only opens for whoever runs the event.
  if (poshEmbedHtml?.includes("posh.vip") && !poshEventUrl(poshEmbedHtml)) {
    return {
      error: "That's not the event's public Posh link. It should look like posh.vip/e/your-event.",
      values: null,
    };
  }
  if (!name || !rawDate) {
    return { error: "Name and date are required.", values: null };
  }
  if (!EVENT_TYPES.includes(type as (typeof EVENT_TYPES)[number])) {
    return { error: "Invalid event type.", values: null };
  }
  if (!EVENT_STATUSES.includes(status as (typeof EVENT_STATUSES)[number])) {
    return { error: "Invalid status.", values: null };
  }

  const date = zonedDateTimeToUtcIso(rawDate, EVENT_TIMEZONE);

  return {
    error: null,
    values: {
      name,
      date,
      location,
      type,
      status,
      description,
      guest_instagram_url: guestInstagramUrl,
      posh_embed_html: poshEmbedHtml,
    },
  } as const;
}

export async function createEvent(
  _prevState: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be signed in to add an event." };
  }
  if (!canManage(await getMyRole())) {
    return { error: "Only owner/admin accounts can add events." };
  }

  const { error, values } = parseEventForm(formData);
  if (error || !values) return { error };

  const image = formData.get("image") as File | null;
  const { url: imageUrl, error: imageError } = await uploadContentImage(
    supabase,
    image
  );
  if (imageError) return { error: imageError };

  const { error: insertError } = await supabase
    .from("events")
    .insert({ ...values, image_url: imageUrl });
  if (insertError) return { error: insertError.message };

  revalidatePath("/eboard/events");
  revalidatePath("/events");
  return { error: null };
}

export async function updateEvent(
  _prevState: EventFormState,
  formData: FormData
): Promise<EventFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be signed in to edit an event." };
  }
  if (!canManage(await getMyRole())) {
    return { error: "Only owner/admin accounts can edit events." };
  }

  const id = formData.get("id") as string;
  if (!id) return { error: "Missing event id." };

  const { error, values } = parseEventForm(formData);
  if (error || !values) return { error };

  // Only touch image_url if a new file was actually chosen — leave the
  // existing cover alone otherwise instead of clearing it.
  const image = formData.get("image") as File | null;
  const { url: imageUrl, error: imageError } = await uploadContentImage(
    supabase,
    image
  );
  if (imageError) return { error: imageError };

  const { error: updateError } = await supabase
    .from("events")
    .update({
      ...values,
      ...(imageUrl ? { image_url: imageUrl } : {}),
    })
    .eq("id", id);
  if (updateError) return { error: updateError.message };

  revalidatePath("/eboard/events");
  revalidatePath("/events");
  return { error: null };
}

export type RecapResult = { error: string | null };

const MAX_RECAP = 2000;
const MAX_PHOTOS = 40;

// The write-up and photos for an event that's over (recap/RecapEditor.tsx).
// Photos are already in storage by now: the browser shrinks them and uploads
// them itself, because Vercel won't take more than 4.5MB in one request. This
// saves the list, in order, and clears out any that were taken off.
//
// The recap shows as plain text on the event page and in the weekly email's
// "Last week at TMC" block (0036).
export async function saveRecap({ eventId, recap, photos }: { eventId: string; recap: string; photos: string[] }): Promise<RecapResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in to save a recap." };
  if (!canManage(await getMyRole())) return { error: "Only owner/admin accounts can save recaps." };

  const text = String(recap ?? "").trim();
  if (text.length > MAX_RECAP) return { error: `Recap is too long (${MAX_RECAP} characters max).` };
  // Found live once: Posh embed code pasted here shows up as raw code.
  if (/<\s*(iframe|script|div|a)\b/i.test(text)) {
    return { error: "The recap is plain text, and that looks like embed code. Posh code goes in the Posh field when you edit the event." };
  }
  if (!Array.isArray(photos) || photos.length > MAX_PHOTOS) return { error: `Keep it to ${MAX_PHOTOS} photos.` };
  const base = supabase.storage.from("content-photos").getPublicUrl("").data.publicUrl.replace(/\/$/, "");
  const urls = [...new Set(photos)];
  const { data: event } = await supabase.from("events").select("photo_urls").eq("id", eventId).maybeSingle();
  if (!event) return { error: "That event doesn't exist." };
  const before: string[] = event.photo_urls ?? [];
  if (!urls.every((u) => typeof u === "string" && (before.includes(u) || u.startsWith(`${base}/recaps/`)))) {
    return { error: "One of those photos didn't upload right. Take it off and add it again." };
  }

  const { error } = await supabase
    .from("events")
    .update({ recap: text || null, photo_urls: urls })
    .eq("id", eventId);
  if (error) return { error: error.message };

  // Only files this page put there. Older ones could be used somewhere else.
  const gone = before.filter((u) => !urls.includes(u) && u.startsWith(`${base}/recaps/`)).map((u) => u.slice(base.length + 1));
  if (gone.length > 0) {
    const { error: removeError } = await supabase.storage.from("content-photos").remove(gone);
    if (removeError) console.error("Failed to delete recap photos:", removeError.message);
  }

  revalidatePath("/eboard", "layout");
  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/");
  return { error: null };
}

export async function deleteEvent(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  if (!canManage(await getMyRole())) return;

  const id = formData.get("id") as string;
  if (!id) return;

  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) {
    console.error("Failed to delete event:", error.code, error.message);
    // 23503 = foreign key: the event has RSVPs or check-ins, which are
    // protected from cascade deletes (0043_protect_event_attendance.sql).
    if (error.code === "23503") redirect("/eboard/events?deleteBlocked=1");
  }

  revalidatePath("/eboard/events");
  revalidatePath("/eboard/events/past");
  revalidatePath("/events");
}
