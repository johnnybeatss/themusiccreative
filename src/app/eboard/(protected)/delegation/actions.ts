"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyRole, canManage } from "@/lib/supabase/role";
import { isDelegationStatus, isTeamArea, DATE_RE } from "@/lib/delegations";
import { emailAssignee } from "@/lib/delegationNotify";

// Who can do what is enforced by RLS in 0049_delegations.sql and
// 0051_delegation_v2.sql. These actions validate input and turn "RLS
// changed zero rows" into a clear message.

// notice: a non-error line shown under the form (e.g. who got emailed).
export type DelegationActionResult = { error: string | null; notice?: string | null };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PATH = "/eboard/delegation";
const BUCKET = "delegation-files";
const MAX_FILES = 10;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const NOT_YOURS = "You can only change tasks you created or that are assigned to you.";

function isAllowedFile(f: File) {
  return f.type.startsWith("image/") || f.type === "application/pdf";
}

function pickFiles(formData: FormData): { files: File[]; error: string | null } {
  const files = (formData.getAll("files") as File[]).filter((f) => f && typeof f === "object" && f.size > 0);
  if (files.length > MAX_FILES) return { files: [], error: `Attach up to ${MAX_FILES} files at a time.` };
  for (const f of files) {
    if (!isAllowedFile(f)) return { files: [], error: `${f.name}: attach images or PDFs.` };
    if (f.size > MAX_FILE_BYTES) return { files: [], error: `${f.name} is over 15MB.` };
  }
  return { files, error: null };
}

async function uploadFiles(delegationId: string, files: File[], userId: string): Promise<string | null> {
  if (files.length === 0) return null;
  const supabase = await createClient();
  for (const f of files) {
    const safe = f.name.replace(/[^\w.\-]+/g, "_").slice(-80) || "file";
    const path = `${delegationId}/${crypto.randomUUID()}-${safe}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, f, { contentType: f.type });
    if (upErr) return `Upload failed for ${f.name}: ${upErr.message}`;
    const { error: rowErr } = await supabase.from("delegation_files").insert({
      delegation_id: delegationId,
      storage_path: path,
      file_name: f.name.slice(0, 200),
      content_type: f.type,
      size_bytes: f.size,
      uploaded_by: userId,
    });
    if (rowErr) {
      await supabase.storage.from(BUCKET).remove([path]);
      return rowErr.message;
    }
  }
  return null;
}

export async function createDelegation(
  _prev: DelegationActionResult,
  formData: FormData
): Promise<DelegationActionResult> {
  const task = ((formData.get("task") as string) || "").trim();
  const details = ((formData.get("details") as string) || "").trim() || null;
  const assigneeRaw = ((formData.get("assignee_id") as string) || "").trim();
  const status = (formData.get("status") as string) || "not_started";
  const kind = formData.get("kind") === "flyer_request" ? "flyer_request" : "task";
  const isPrivate = formData.get("is_private") === "on";
  const areaRaw = kind === "flyer_request" ? "flyers" : ((formData.get("area") as string) || "").trim();
  const dueRaw = ((formData.get("due_on") as string) || "").trim();

  if (!task) return { error: "Describe the task." };
  if (task.length > 200) return { error: "Keep the task under 200 characters." };
  if (details && details.length > 2000) return { error: "Keep the description under 2,000 characters." };
  if (assigneeRaw && !UUID_RE.test(assigneeRaw)) return { error: "Pick a valid assignee." };
  if (!isDelegationStatus(status)) return { error: "Pick a valid status." };
  if (areaRaw && !isTeamArea(areaRaw)) return { error: "Pick a valid role." };
  if (dueRaw && (!DATE_RE.test(dueRaw) || Number.isNaN(Date.parse(dueRaw)))) return { error: "Pick a valid due date." };
  const { files, error: fileErr } = pickFiles(formData);
  if (fileErr) return { error: fileErr };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in again to add tasks." };

  const { data: last } = await supabase
    .from("delegations")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: row, error } = await supabase
    .from("delegations")
    .insert({
      task,
      details,
      kind,
      is_private: isPrivate,
      assignee_id: assigneeRaw || null,
      area: areaRaw || null,
      due_on: dueRaw || null,
      status,
      sort_order: (last?.sort_order ?? 0) + 1,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !row) return { error: error?.message ?? "Couldn't add the task." };

  const uploadErr = await uploadFiles(row.id, files, user.id);
  revalidatePath(PATH);
  if (uploadErr) return { error: `Task added, but ${uploadErr}` };

  // Email the assignee so the task reaches them without a text. Skipped
  // when you assign yourself. A failed email never undoes the task.
  let notice: string | null = null;
  if (assigneeRaw) {
    const { data: me } = await supabase.rpc("my_member_id");
    if (me !== assigneeRaw) {
      const { data: meRow } = me
        ? await supabase.from("e_board_members").select("name").eq("id", me).maybeSingle()
        : { data: null };
      const sent = await emailAssignee({ assigneeId: assigneeRaw, task, details, dueOn: dueRaw || null, assignedBy: meRow?.name ?? null });
      notice = sent.sent ? "Task added and emailed to the assignee." : sent.note ? `Task added, but ${sent.note}` : null;
    }
  }
  return { error: null, notice };
}

export async function setDelegationStatus(id: string, status: string): Promise<DelegationActionResult> {
  if (!UUID_RE.test(id) || !isDelegationStatus(status)) return { error: "Invalid update." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("delegations").update({ status }).eq("id", id).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: NOT_YOURS };
  revalidatePath(PATH);
  return { error: null };
}

// "I'll take it": assigns an unassigned task to the signed-in member.
export async function claimDelegation(id: string): Promise<DelegationActionResult> {
  if (!UUID_RE.test(id)) return { error: "Invalid task." };
  const supabase = await createClient();
  const { data: me } = await supabase.rpc("my_member_id");
  if (!me) return { error: "Your login isn't linked to your Team entry yet. Ask an admin to link it on the Team page." };
  const { data, error } = await supabase
    .from("delegations")
    .update({ assignee_id: me })
    .eq("id", id)
    .is("assignee_id", null)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Someone already took this task." };
  revalidatePath(PATH);
  return { error: null };
}

export async function updateDelegationDetails(
  _prev: DelegationActionResult,
  formData: FormData
): Promise<DelegationActionResult> {
  const id = (formData.get("id") as string) || "";
  if (!UUID_RE.test(id)) return { error: "Invalid task." };
  const details = ((formData.get("details") as string) || "").trim() || null;
  if (details && details.length > 2000) return { error: "Keep the description under 2,000 characters." };
  const { files, error: fileErr } = pickFiles(formData);
  if (fileErr) return { error: fileErr };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in again." };

  const { data, error } = await supabase.from("delegations").update({ details }).eq("id", id).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: NOT_YOURS };

  const uploadErr = await uploadFiles(id, files, user.id);
  revalidatePath(PATH);
  return { error: uploadErr };
}

export async function deleteDelegation(id: string): Promise<DelegationActionResult> {
  if (!UUID_RE.test(id)) return { error: "Invalid task." };
  const supabase = await createClient();
  const { data: files } = await supabase.from("delegation_files").select("storage_path").eq("delegation_id", id);
  const { data, error } = await supabase.from("delegations").delete().eq("id", id).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Only whoever created a task, or an admin, can delete it." };
  if (files?.length) await supabase.storage.from(BUCKET).remove(files.map((f) => f.storage_path));
  revalidatePath(PATH);
  return { error: null };
}

// Display order only, owner/admin only (reorder_delegations in 0051).
export async function saveDelegationOrder(ids: string[]): Promise<DelegationActionResult> {
  const role = await getMyRole();
  if (!canManage(role)) return { error: "Only owners and admins can reorder the board." };
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || !ids.every((id) => UUID_RE.test(id))) {
    return { error: "Invalid order." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_delegations", { ordered_ids: ids });
  if (error) return { error: error.message };
  revalidatePath(PATH);
  return { error: null };
}

export async function setMeetingCaller(formData: FormData): Promise<void> {
  const role = await getMyRole();
  if (!canManage(role)) return;
  const callerId = ((formData.get("caller_id") as string) || "").trim();
  if (callerId && !UUID_RE.test(callerId)) return;
  const supabase = await createClient();
  await supabase
    .from("eboard_settings")
    .upsert({ key: "meeting", value: { day: "wednesday", caller_id: callerId || null }, updated_at: new Date().toISOString() });
  revalidatePath(PATH);
}
