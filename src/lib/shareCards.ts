// One link-preview card per public page: src/app/og/[card]/route.ts draws
// them, src/lib/pageMetadata.ts points each page at its own. Photos are picked
// so the title doesn't land on anyone's face.
export const SHARE_CARDS = {
  home: { photo: "footage/band.webp", focusY: 0.35, line: "The music club at FIU" },
  events: { photo: "footage/panel.webp", focusY: 0.5, title: "Events", line: "Workshops, studio camps, showcases and meetups at FIU" },
  calendar: { photo: "footage/mixer.webp", focusY: 0.6, title: "Calendar", line: "Every event in one place" },
  opportunities: { photo: "footage/panel2.webp", focusY: 0.5, title: "Opportunities", line: "Internships, contests and gigs" },
  team: { photo: "footage/circle.webp", focusY: 0.35, title: "The E-Board", line: "Who runs The Music Creative" },
  merch: { photo: "footage/stage.webp", focusY: 0.4, title: "Merch", line: "The first drop is on the way" },
  join: { photo: "footage/dj.webp", focusY: 0.2, title: "Join the club", line: "Producers, artists, DJs, songwriters. Any level." },
  "join-team": { photo: "footage/workshop.webp", focusY: 0.4, title: "Join the team", line: "Apply for the E-Board" },
  "dj-booking": { photo: "footage/hands.webp", focusY: 0.5, title: "DJ for us", line: "Get on the list we book from" },
  collab: { photo: "footage/guitar.webp", focusY: 0.4, title: "Collab board", line: "Find someone to make music with" },
  partners: { photo: "footage/group.webp", focusY: 0.75, title: "Work with us", line: "Studios, brands, venues and artists" },
} as const satisfies Record<string, { photo: string; focusY: number; title?: string; line: string }>;

export type ShareCardName = keyof typeof SHARE_CARDS;

// Bump when the card design changes: phones and apps remember a preview by
// its address, so a new design needs a new one.
const VERSION = "2027";

export function shareCardUrl(path: string): string {
  const name = path.replace(/^\//, "") || "home";
  return `https://themusiccreative.org/og/${name in SHARE_CARDS ? name : "home"}?v=${VERSION}`;
}

export function eventCardUrl(event: { id: string; name: string; date: string; image_url: string | null; photo_urls?: string[] | null }): string {
  let h = 5381;
  for (const c of `${event.name}|${event.date}|${event.image_url ?? ""}|${event.photo_urls?.[0] ?? ""}`) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return `https://themusiccreative.org/og/event/${event.id}?v=${VERSION}-${h.toString(36)}`;
}
