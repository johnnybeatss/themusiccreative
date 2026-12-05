import { createClient } from "@/lib/supabase/server";
import { getEffectiveRole, canManage } from "@/lib/supabase/role";
import LiveRefresh from "@/components/delegation/LiveRefresh";
import TablingView, { type TablingLog, type TablingMember } from "./TablingView";
import { DEFAULT_REQUIRED, semesterFor } from "./semester";

type Log = {
  id: string;
  member_id: string;
  tabled_on: string;
  event_name: string | null;
  note: string | null;
  created_by: string | null;
  type: { name: string } | { name: string }[] | null;
};

const LIVE_TABLES = ["tabling_logs"];

// Each E-Board member owes a set number of tablings per semester (default 2,
// set by owners/admins). Members log their own; admins can log for anyone.
export default async function TablingPage() {
  const supabase = await createClient();
  const role = await getEffectiveRole();
  const manager = canManage(role);
  const now = new Date();
  const semester = semesterFor(now);
  const today = now.toISOString().slice(0, 10);

  const [{ data: authData }, me, members, types, quota, logs, inquiries] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("my_member_id"),
    supabase.from("e_board_members").select("id, name, role, photo_url").order("sort_order", { ascending: true }),
    supabase.from("tabling_types").select("id, name, active").order("sort_order", { ascending: true }),
    supabase.from("tabling_quotas").select("required").eq("semester", semester).maybeSingle(),
    supabase
      .from("tabling_logs")
      .select("id, member_id, tabled_on, event_name, note, created_by, type:tabling_types(name)")
      .eq("semester", semester)
      .order("tabled_on", { ascending: false }),
    // DJ Inquiries are owner/admin-only (RLS); for everyone else this is empty.
    manager
      ? supabase.from("dj_inquiries").select("id, requester_name, event_type, created_at").order("created_at", { ascending: false }).limit(5)
      : Promise.resolve({ data: [] as { id: string; requester_name: string; event_type: string; created_at: string }[] }),
  ]);

  const userId = authData.user?.id ?? null;
  const myMemberId = (me.data as string | null) ?? null;
  const roster = (members.data ?? []) as TablingMember[];
  const allTypes = (types.data ?? []) as { id: string; name: string; active: boolean }[];
  const required = quota.data?.required ?? DEFAULT_REQUIRED;
  const entries: TablingLog[] = ((logs.data ?? []) as Log[]).map(({ type, ...l }) => ({ ...l, typeName: (Array.isArray(type) ? type[0]?.name : type?.name) ?? "Tabling" }));

  return (
    <TablingView
      live={<LiveRefresh tables={LIVE_TABLES} />}
      manager={manager}
      semester={semester}
      today={today}
      userId={userId}
      myMemberId={myMemberId}
      roster={roster}
      allTypes={allTypes}
      required={required}
      entries={entries}
      inquiries={inquiries.data ?? []}
    />
  );
}
