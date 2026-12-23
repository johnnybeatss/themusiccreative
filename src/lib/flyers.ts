// Some fall 2026 events were saved with the club logo as their image. This
// swaps in the real flyer where we have one; null means there isn't one, so
// the event shows as text. New events just upload their flyer in the hub.
const SAVED: Record<string, string | null> = {
  "2ee0e8e4-0b31-4613-9363-6eb3027210dc": "/footage/flyer-lucrative.webp",
  "894c61c5-1745-49e2-b58e-6a1e55471e90": "/footage/flyer-sgo.webp",
  "9e9a01e8-a010-46a5-a52a-34b69cdcca25": "/footage/flyer-bash.webp",
  "782b7e5a-887d-4098-914d-4548bba83616": "/footage/flyer-bmb.webp",
  "3f2820f0-3b98-4733-9250-2fa7380be5bc": null,
  "a68399e8-978a-434c-9f19-86781aa185b5": null,
};

export function flyerFor(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  const id = imageUrl.split("/").pop()?.split(".")[0] ?? "";
  return id in SAVED ? SAVED[id] : imageUrl;
}

// "TMC X " starts nearly every event name. Next to the club's own logo it
// only gets in the way of the part people read.
export function shortEventName(name: string): string {
  return name.trim().replace(/^TMC\s*x\s+/i, "");
}

// What to show for an event: its flyer, or the first photo from the night.
export function eventPicture(e: { image_url: string | null; photo_urls?: string[] | null }): string | null {
  return flyerFor(e.image_url) ?? e.photo_urls?.[0] ?? null;
}

// "Workshop at GC 150". "Other" is only there for the hub, so it's left out.
export function eventPlace(e: { type: string; location: string | null }): string {
  if (e.type === "Other") return e.location ?? "";
  return e.location ? `${e.type} at ${e.location}` : e.type;
}
