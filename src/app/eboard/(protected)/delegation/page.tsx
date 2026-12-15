import { createClient } from "@/lib/supabase/server";
import { getEffectiveRole, canManage } from "@/lib/supabase/role";
import { signedUrlMap } from "@/lib/dbAggregates";
import DelegationBoard from "@/components/delegation/DelegationBoard";
import LiveRefresh from "@/components/delegation/LiveRefresh";
import { isTeamArea, type DelegationKind, type DelegationRow, type DelegationStatus, type TeamArea } from "@/lib/delegations";
import DelegationForm from "./DelegationForm";
import DelegationTabs from "./DelegationTabs";
import {
  saveDelegationOrder,
  setDelegationStatus,
  deleteDelegation,
  claimDelegation,
  updateDelegationDetails,
  setMeetingCaller,
} from "./actions";

type Member = { id: string; name: string; role: string; area: string | null; photo_url: string | null; pair_id: string | null; pair_name: string | null };
type Raw = {
  id: string;
  task: string;
  details: string | null;
  status: DelegationStatus;
  sort_order: number;
  kind: DelegationKind;
  is_private: boolean;
  area: string | null;
  due_on: string | null;
  assignee_id: string | null;
  created_by: string | null;
  event: { name: string } | { name: string }[] | null;
  files: { id: string; storage_path: string; file_name: string; content_type: string | null }[] | null;
};

const LIVE_TABLES = ["delegations"];

// Every signed-in E-Board member sees the board and can add tasks, update
// their own, and claim unassigned ones. Owners/admins can change anything
// and set the priority order. RLS: 0049 + 0051.
export default async function DelegationPage() {
  const supabase = await createClient();
  const role = await getEffectiveRole();
  const manager = canManage(role);

  // Weekly meeting task + event follow-ups (idempotent; 0051).
  const auto = await supabase.rpc("ensure_delegation_automations");
  if (auto.error) console.error("ensure_delegation_automations:", auto.error.message);

  const [{ data: authData }, me, tasks, members, settings] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("my_member_id"),
    supabase
      .from("delegations")
      .select(
        "id, task, details, status, sort_order, kind, is_private, area, due_on, assignee_id, created_by, event:events(name), files:delegation_files(id, storage_path, file_name, content_type)"
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase.from("e_board_members").select("id, name, role, area, photo_url, pair_id, pair_name").order("sort_order", { ascending: true }),
    supabase.from("eboard_settings").select("value").eq("key", "meeting").maybeSingle(),
  ]);

  const userId = authData.user?.id ?? null;
  const myMemberId = (me.data as string | null) ?? null;
  const roster = (members.data ?? []) as Member[];
  const byId = new Map(roster.map((m) => [m.id, m]));
  const raw = (tasks.data ?? []) as Raw[];
  const loadError = tasks.error?.message ?? null;
  if (loadError) console.error("Failed to load delegations:", loadError);

  const urls = await signedUrlMap(
    supabase,
    "delegation-files",
    raw.flatMap((r) => (r.files ?? []).map((f) => f.storage_path)),
    60 * 60
  );

  const rows: DelegationRow[] = raw.map((r) => {
    const a = r.assignee_id ? byId.get(r.assignee_id) : undefined;
    const pair = a?.pair_id ? byId.get(a.pair_id) : undefined;
    const mineAsAssignee = Boolean(myMemberId && r.assignee_id === myMemberId);
    const mineAsCreator = Boolean(userId && r.created_by === userId);
    return {
      id: r.id,
      task: r.task,
      details: r.details,
      status: r.status,
      sort_order: r.sort_order,
      kind: r.kind,
      isPrivate: r.is_private,
      area: isTeamArea(r.area) ? r.area : null,
      dueOn: r.due_on,
      eventName: (Array.isArray(r.event) ? r.event[0]?.name : r.event?.name) ?? null,
      assignee: a
        ? { id: a.id, name: a.name, role: a.role, area: isTeamArea(a.area) ? a.area : null, photo_url: a.photo_url, pair: pair ? { id: pair.id, name: pair.name } : a.pair_name ? { id: `name:${a.pair_name}`, name: a.pair_name } : null }
        : null,
      files: (r.files ?? []).map((f) => ({
        id: f.id,
        name: f.file_name,
        url: urls.get(f.storage_path) ?? null,
        isImage: (f.content_type ?? "").startsWith("image/"),
      })),
      canEdit: manager || mineAsAssignee || mineAsCreator,
      canDelete: manager || mineAsCreator,
      mine: mineAsAssignee || mineAsCreator,
    };
  });

  const meeting = (settings.data?.value ?? null) as { day?: string; caller_id?: string | null } | null;
  const caller = meeting?.caller_id ? byId.get(meeting.caller_id) : undefined;
  const day = meeting?.day || "wednesday";
  const meetingDay = day.charAt(0).toUpperCase() + day.slice(1);

  return (
    <div>
      <LiveRefresh tables={LIVE_TABLES} />
      <h1 className="font-display text-3xl tracking-wide text-ivory">DELEGATION</h1>
      <div className="mt-2 h-1 w-16 bg-gold" />
      <p className="mt-4 text-sm text-steel-light">Who owns what, in priority order.</p>
      <DelegationTabs active="tasks" />

      {loadError && (
        <p role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          Couldn&apos;t load the board: {loadError}. If this says a table or column doesn&apos;t exist, run
          supabase/migrations/0049_delegations.sql, 0051_delegation_v2.sql and 0052_team_roles_and_due_dates.sql in the Supabase SQL editor.
        </p>
      )}

      {!myMemberId && (
        <p className="mt-4 rounded-lg border border-navy-800 bg-navy-900 px-3 py-2 text-sm text-steel-light">
          Your login isn&apos;t linked to your Team entry yet, so tasks assigned to you won&apos;t show as yours. An admin
          can link it on the Team page.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-steel-light">
        <span>
          Team call: <span className="text-ivory">{meetingDay}s, daytime</span> · called by{" "}
          <span className="text-ivory">{caller?.name ?? "nobody yet"}</span>
        </span>
        <span>
          GBM: <span className="text-ivory">monthly, start of the month</span>
        </span>
        {manager && (
          <form action={setMeetingCaller} className="flex items-center gap-2">
            <label className="sr-only" htmlFor="caller_id">
              Who calls the weekly team call
            </label>
            <select
              key={meeting?.caller_id ?? "none"}
              id="caller_id"
              name="caller_id"
              defaultValue={meeting?.caller_id ?? ""}
              className="rounded-lg border border-navy-800 bg-navy-900 px-2 py-1 text-xs text-ivory focus:border-gold focus:outline-none"
            >
              <option value="">Nobody</option>
              {roster.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-full border border-navy-700 px-3 py-1 text-xs font-semibold uppercase tracking-wide hover:text-ivory">
              Change
            </button>
          </form>
        )}
      </div>

      <DelegationForm members={roster.map(({ id, name, role, area }) => ({ id, name, role, area: (isTeamArea(area) ? area : null) as TeamArea | null }))} />

      <div className="mt-8">
        <DelegationBoard
          // Remount with fresh server data after any change (incl. live updates).
          key={rows.map((r) => `${r.id}:${r.status}:${r.assignee?.id ?? ""}:${r.files?.length ?? 0}:${r.details?.length ?? 0}`).join("|")}
          initialRows={rows}
          canEdit={manager}
          showMine={Boolean(myMemberId || userId)}
          onSaveOrder={saveDelegationOrder}
          onSetStatus={setDelegationStatus}
          onDelete={deleteDelegation}
          onClaim={myMemberId ? claimDelegation : undefined}
          detailsAction={updateDelegationDetails}
        />
      </div>
    </div>
  );
}
