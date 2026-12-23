import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import HubMenu, { HubLink } from "@/components/hub/HubMenu";
import { visibleHubGroups } from "@/lib/hubLinks";
import { canManage, isOwner, type MyProfile } from "@/lib/supabase/role";
import { enterDemoView, exitDemoView } from "@/app/eboard/(protected)/demoViewActions";

const ROLE_LABELS: Record<MyProfile["role"], string> = {
  owner: "Owner",
  admin: "Admin",
  eboard: "E-Board",
};

// The hub's menu: a column on wider screens, one button on phones.
export default function EboardNav({
  profile,
  isDemoActive = false,
  canToggleDemo = false,
  unreadCounts = {},
}: {
  // Already role-downgraded when demo mode is active (see
  // getEffectiveProfile() in layout.tsx). isDemoActive/canToggleDemo are only
  // for the toggle itself.
  profile: MyProfile | null;
  isDemoActive?: boolean;
  canToggleDemo?: boolean;
  // Keyed by href, see getUnreadCountsByHref() in unreadCounts.ts.
  unreadCounts?: Record<string, number>;
}) {
  const role = profile?.role ?? null;
  const groups = visibleHubGroups({ manage: canManage(role), owner: isOwner(role) });
  const total = groups.flatMap((g) => g.links).reduce((n, l) => n + (unreadCounts[l.href] ?? 0), 0);

  return (
    <HubMenu total={total}>
      {canToggleDemo && isDemoActive && (
        <form action={exitDemoView} className="mb-5">
          <p>You&apos;re seeing what E-Board members see.</p>
          <button type="submit" className="key key-ivory key-sm mt-3">
            Back to owner view
          </button>
        </form>
      )}
      <HubLink href="/eboard" label="Dashboard" />
      {groups.map((g) => (
        <div key={g.label} className="mt-5">
          <h2 className="px-3 pb-1 font-display text-xl text-accent">{g.label}</h2>
          <ul>
            {g.links.map((l) => (
              <li key={l.href}>
                <HubLink href={l.href} label={l.label} count={unreadCounts[l.href]} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="mt-6 border-t border-navy-800 px-3 pt-5">
        <p className="truncate font-medium">{profile?.displayName || "No name yet"}</p>
        {profile && <p className="text-steel-light">{ROLE_LABELS[profile.role]}</p>}
        <div className="mt-1 flex flex-col items-start">
          <Link href="/eboard/profile" className="act">
            Edit your name
          </Link>
          {canToggleDemo && !isDemoActive && (
            <form action={enterDemoView}>
              <button type="submit" className="act">
                View as E-Board
              </button>
            </form>
          )}
          <SignOutButton />
        </div>
      </div>
    </HubMenu>
  );
}
