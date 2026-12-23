// Every page in the E-Board hub, in menu order. The menu and the dashboard
// both read this. `access` only decides what's shown: RLS and each page's own
// role check are what actually protect the data.
type HubLink = {
  href: string;
  label: string;
  about: string;
  // manage = owner/admin, owner = owner only.
  access?: "manage" | "owner";
};

export const HUB_GROUPS: { label: string; links: HubLink[] }[] = [
  {
    label: "Website",
    links: [
      { href: "/eboard/events", label: "Events", about: "What shows on the public Events page and calendar, plus RSVPs and recaps." },
      { href: "/eboard/team", label: "Team", about: "Photos, bios and order for the public Team page." },
      { href: "/eboard/opportunities", label: "Opportunities", about: "Listings on the public Opportunities page." },
      { href: "/eboard/videos", label: "Feed videos", about: "The clips on the homepage.", access: "manage" },
      { href: "/eboard/checkin", label: "Check-in", about: "Event QR codes and attendance.", access: "manage" },
      { href: "/eboard/qr-codes", label: "Flyer QR codes", about: "Codes for flyers and tabling that count scans and sign-ups.", access: "manage" },
    ],
  },
  {
    label: "Inboxes",
    links: [
      { href: "/eboard/join-submissions", label: "Join submissions", about: "People who signed up for the club.", access: "manage" },
      { href: "/eboard/dj-inquiries", label: "DJ inquiries", about: "DJs who want to play our events.", access: "manage" },
      { href: "/eboard/partners", label: "Partner inquiries", about: "Studios, brands and venues who wrote in.", access: "manage" },
      { href: "/eboard/team-applications", label: "Team applications", about: "People applying to E-Board, with resumes.", access: "manage" },
      { href: "/eboard/collab", label: "Collab board", about: "Approve posts before they go public.", access: "manage" },
      { href: "/eboard/feedback", label: "Feedback", about: "What people sent through the feedback page.", access: "manage" },
      { href: "/eboard/track-submissions", label: "Track submissions", about: "Music sent in before the homepage form came down.", access: "manage" },
    ],
  },
  {
    label: "Running the club",
    links: [
      { href: "/eboard/delegation", label: "Delegation", about: "Who owns what. Claim tasks, add files, request flyers." },
      { href: "/eboard/delegation/tabling", label: "Tabling", about: "This semester's requirement and who has met it." },
      { href: "/eboard/weekly-email", label: "Weekly email", about: "Review and send the Monday draft.", access: "manage" },
      { href: "/eboard/reports", label: "Weekly report", about: "This week's events, to-dos and content ideas." },
      { href: "/eboard/notes", label: "Leadership notes", about: "Notes for E-Board only." },
    ],
  },
  {
    label: "Reference",
    links: [
      { href: "/eboard/calendar", label: "Meeting calendar", about: "When E-Board meets." },
      { href: "/eboard/resources", label: "Drive resources", about: "Team deck and shared files." },
      { href: "/eboard/brand-kit", label: "Brand kit", about: "Logo, colors, fonts and graphics." },
      { href: "/eboard/analytics", label: "Analytics", about: "Website traffic.", access: "owner" },
    ],
  },
];

export function visibleHubGroups({ manage, owner }: { manage: boolean; owner: boolean }) {
  return HUB_GROUPS.map((g) => ({
    ...g,
    links: g.links.filter((l) => (l.access === "owner" ? owner : l.access === "manage" ? manage : true)),
  })).filter((g) => g.links.length > 0);
}
