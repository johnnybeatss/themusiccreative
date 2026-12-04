import Link from "next/link";
import {
  LayoutDashboard,
  FileText,
  Calendar,
  FolderOpen,
  StickyNote,
  PartyPopper,
  MessageSquare,
  Video,
  Music,
  Briefcase,
  UserPlus,
  Disc3,
  Users,
  Mail,
  BarChart3,
  Mic2,
  Swords,
  Handshake,
  QrCode,
  ListChecks,
  ClipboardCheck,
  Palette,
} from "lucide-react";
import SignOutButton from "@/components/SignOutButton";
import { canManage, isOwner, type MyProfile } from "@/lib/supabase/role";
import { enterDemoView, exitDemoView } from "@/app/eboard/(protected)/demoViewActions";

// Grouped instead of one flat 15-item list — a flat list got hard to scan
// as the hub grew (see the website review, Aug 2026). Groups with zero
// visible links after the owner/admin filter below (e.g. "Inboxes" for an
// eboard-tier member) are skipped entirely rather than showing an empty
// section header.
const NAV_GROUPS = [
  {
    label: null,
    links: [{ href: "/eboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Content",
    links: [
      { href: "/eboard/events", label: "Events", icon: PartyPopper },
      { href: "/eboard/team", label: "Team", icon: Users },
      { href: "/eboard/opportunities", label: "Opportunities", icon: Briefcase },
      { href: "/eboard/videos", label: "Feed Videos", icon: Video },
      { href: "/eboard/track", label: "Weekly Spotlight", icon: Music },
      { href: "/eboard/battles", label: "Spotlight Battles", icon: Swords },
      { href: "/eboard/checkin", label: "Check-in", icon: QrCode },
    ],
  },
  {
    label: "Inboxes",
    links: [
      {
        href: "/eboard/join-submissions",
        label: "Join Submissions",
        icon: UserPlus,
      },
      { href: "/eboard/dj-inquiries", label: "DJ Inquiries", icon: Disc3 },
      {
        href: "/eboard/team-applications",
        label: "Team Applications",
        icon: UserPlus,
      },
      {
        href: "/eboard/track-submissions",
        label: "Track Submissions",
        icon: Mic2,
      },
      { href: "/eboard/collab", label: "Collab Board", icon: Handshake },
      { href: "/eboard/feedback", label: "Feedback", icon: MessageSquare },
    ],
  },
  {
    label: "Communication",
    links: [
      { href: "/eboard/weekly-email", label: "Weekly Email", icon: Mail },
      { href: "/eboard/delegation", label: "Delegation", icon: ListChecks },
      { href: "/eboard/delegation/tabling", label: "Tabling", icon: ClipboardCheck },
      { href: "/eboard/reports", label: "Weekly Reports", icon: FileText },
      { href: "/eboard/notes", label: "Leadership Notes", icon: StickyNote },
    ],
  },
  {
    label: "Resources",
    links: [
      { href: "/eboard/calendar", label: "Meeting Calendar", icon: Calendar },
      { href: "/eboard/resources", label: "Drive Resources", icon: FolderOpen },
      { href: "/eboard/brand-kit", label: "Brand Kit", icon: Palette },
      { href: "/eboard/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
];

const ROLE_LABELS: Record<MyProfile["role"], string> = {
  owner: "Owner",
  admin: "Admin",
  eboard: "E-Board",
};

// Vertical sidebar for the E-Board section — stacked as a left rail on
// sm+ screens, and as a compact vertical list above the content on mobile
// (see layout.tsx for the flex-col/flex-row switch).
export default function EboardNav({
  profile,
  isDemoActive = false,
  canToggleDemo = false,
  unreadCounts = {},
}: {
  profile: MyProfile | null;
  // profile is already role-downgraded when demo mode is active (see
  // getEffectiveProfile() in layout.tsx) — isDemoActive/canToggleDemo are
  // only for rendering the toggle control itself.
  isDemoActive?: boolean;
  canToggleDemo?: boolean;
  // Keyed by href — see getUnreadCountsByHref() in unreadCounts.ts.
  unreadCounts?: Record<string, number>;
}) {
  // Same shared-team-inbox unread badge as Feedback, now covering all
  // five owner/admin-only inboxes (see supabase/migrations/0017, 0021, 0022).
  const UNREAD_COUNTS = unreadCounts;
  // Feedback, Join Submissions, DJ Inquiries, Team Applications, Weekly
  // Email, and Track Submissions are all owner/admin-only (see
  // supabase/migrations/0011_feedback_admin_only.sql,
  // 0014_join_and_dj_inquiries.sql, 0021_team_applications.sql,
  // 0022_weekly_email_drafts.sql, 0029_track_submissions.sql) — no point
  // showing eboard-tier members a link that just lands on a read-only
  // page. Feed Videos and Weekly Spotlight are edit-restricted too
  // (owner/admin and owner-only respectively — see their actions.ts), so
  // they're hidden the same way.
  const OWNER_ADMIN_ONLY = [
    "/eboard/feedback",
    "/eboard/join-submissions",
    "/eboard/dj-inquiries",
    "/eboard/team-applications",
    "/eboard/weekly-email",
    "/eboard/videos",
    "/eboard/track",
    "/eboard/track-submissions",
    // 0033/0034/0035 — all owner/admin-only at the RLS level.
    "/eboard/battles",
    "/eboard/checkin",
    "/eboard/collab",
  ];
  // Stricter than OWNER_ADMIN_ONLY — site traffic data, owner account only
  // (see src/app/eboard/(protected)/analytics/page.tsx).
  const OWNER_ONLY = ["/eboard/analytics"];
  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    links: g.links.filter((l) => {
      if (OWNER_ONLY.includes(l.href)) return isOwner(profile?.role ?? null);
      if (OWNER_ADMIN_ONLY.includes(l.href))
        return canManage(profile?.role ?? null);
      return true;
    }),
  })).filter((g) => g.links.length > 0);

  return (
    <nav className="flex flex-col gap-1 border-b border-navy-800 pb-6 sm:w-52 sm:shrink-0 sm:border-b-0 sm:border-r sm:border-navy-800 sm:pb-0 sm:pr-6">
      {canToggleDemo && (
        <div className="mb-3">
          {isDemoActive ? (
            <form action={exitDemoView}>
              <div className="rounded-lg border border-gold bg-gold/10 px-3 py-2">
                <p className="text-xs font-semibold text-accent">
                  Viewing as E-Board (demo)
                </p>
                <button
                  type="submit"
                  className="mt-1 text-xs text-steel-light underline transition-colors hover:text-accent"
                >
                  Exit demo view
                </button>
              </div>
            </form>
          ) : (
            <form action={enterDemoView}>
              <button
                type="submit"
                className="w-full rounded-lg border border-navy-800 px-3 py-2 text-left text-xs font-medium text-steel-light transition-colors hover:border-gold hover:text-accent"
              >
                View as E-Board
              </button>
            </form>
          )}
        </div>
      )}
      {profile && (
        <p className="mb-2 px-3 text-xs uppercase tracking-wide text-steel-light">
          Signed in as{" "}
          <span className="font-semibold text-accent">
            {ROLE_LABELS[profile.role]}
          </span>
        </p>
      )}
      {visibleGroups.map((g, i) => (
        <div key={g.label ?? `group-${i}`} className={i > 0 ? "mt-4" : undefined}>
          {g.label && (
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-steel-light/70">
              {g.label}
            </p>
          )}
          <ul className="flex flex-col gap-1">
            {g.links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-steel-light transition-colors hover:bg-navy-900 hover:text-accent"
                >
                  <l.icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span className="flex-1">{l.label}</span>
                  {(UNREAD_COUNTS[l.href] ?? 0) > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-xs font-bold text-white">
                      {UNREAD_COUNTS[l.href]}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="mt-6 flex flex-col gap-3 border-t border-navy-800 pt-4">
        <div className="flex items-center justify-between gap-2 px-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ivory">
              {profile?.displayName || "Set your name"}
            </p>
            <Link
              href="/eboard/profile"
              className="text-xs text-steel-light hover:text-accent"
            >
              Edit name
            </Link>
          </div>
        </div>
        <div className="px-3">
          <SignOutButton />
        </div>
      </div>
    </nav>
  );
}
