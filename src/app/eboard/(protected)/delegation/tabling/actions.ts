"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyRole, canManage } from "@/lib/supabase/role";

// RLS in 0051_delegation_v2.sql: members log their own tablings, owners and
// admins can log for anyone, set the quota and add tabling types.

export type TablingResult = { error: string | null };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PATH = "/eboard/delegation/tabling";

export async function logTabling(_prev: TablingResult, formData: FormData): Promise<TablingResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in again." };

  const manager = canManage(await getMyRole());
  const { data: me } = await supabase.rpc("my_member_id");
  const memberRaw = ((formData.get("member_id") as string) || "").trim();
  const memberId = manager && memberRaw ? memberRaw : (me as string | null);
  if (!memberId) return { error: "Your login isn't linked to your Team entry yet. Ask an admin to link it on the Team page." };
  if (!UUID_RE.test(memberId)) return { error: "Pick who tabled." };

  const typeId = ((formData.get("type_id") as string) || "").trim();
  const day = ((formData.get("tabled_on") as string) || "").trim();
  const eventName = ((formData.get("event_name") as string) || "").trim() || null;
  const note = ((formData.get("note") as string) || "").trim() || null;
  if (!UUID_RE.test(typeId)) return { error: "Pick the kind of tabling." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: "Pick the date." };
  if (eventName && eventName.length > 120) return { error: "Keep the event name under 120 characters." };
  if (note && note.length > 500) return { error: "Keep the note under 500 characters." };

  const { error } = await supabase.from("tabling_logs").insert({
    member_id: memberId,
    type_id: typeId,
    tabled_on: day,
    event_name: eventName,
    note,
    created_by: user.id,
  });
  if (error) return { error: error.message };
  revalidatePath(PATH);
  return { error: null };
}

export async function deleteTabling(formData: FormData): Promise<void> {
  const id = (formData.get("id") as string) || "";
  if (!UUID_RE.test(id)) return;
  const supabase = await createClient();
  await supabase.from("tabling_logs").delete().eq("id", id);
  revalidatePath(PATH);
}

export async function setQuota(formData: FormData): Promise<void> {
  if (!canManage(await getMyRole())) return;
  const semester = (formData.get("semester") as string) || "";
  const required = Number(formData.get("required"));
  if (!/^\d{4}-(spring|summer|fall)$/.test(semester) || !Number.isInteger(required) || required < 0 || required > 10) return;
  const supabase = await createClient();
  await supabase.from("tabling_quotas").upsert({ semester, required, updated_at: new Date().toISOString() });
  revalidatePath(PATH);
}

export async function addTablingType(formData: FormData): Promise<void> {
  if (!canManage(await getMyRole())) return;
  const name = ((formData.get("name") as string) || "").trim();
  if (!name || name.length > 40) return;
  const supabase = await createClient();
  const { data: last } = await supabase.from("tabling_types").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  await supabase.from("tabling_types").insert({ name, sort_order: (last?.sort_order ?? 0) + 1 });
  revalidatePath(PATH);
}

export async function toggleTablingType(formData: FormData): Promise<void> {
  if (!canManage(await getMyRole())) return;
  const id = (formData.get("id") as string) || "";
  if (!UUID_RE.test(id)) return;
  const active = formData.get("active") === "true";
  const supabase = await createClient();
  await supabase.from("tabling_types").update({ active: !active }).eq("id", id);
  revalidatePath(PATH);
}
