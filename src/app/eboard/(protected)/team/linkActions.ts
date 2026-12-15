"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyRole, canManage } from "@/lib/supabase/role";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LinkResult = { error: string | null; savedId?: string };

// Sets a member's marketing pair (kept two-way: if Aileen's pair is Sophia,
// Sophia's pair is Aileen) and which login belongs to them. Owner/admin only;
// e_board_members writes are owner/admin under RLS (0025).
export async function setMemberLinks(_prev: LinkResult, formData: FormData): Promise<LinkResult> {
  if (!canManage(await getMyRole())) return { error: "Only owner/admin accounts can change this." };
  const id = (formData.get("id") as string) || "";
  const pairId = ((formData.get("pair_id") as string) || "").trim() || null;
  const profileId = ((formData.get("profile_id") as string) || "").trim() || null;
  // A typed name is used only when no Team member is picked.
  const pairName = pairId ? null : ((formData.get("pair_name") as string) || "").trim().slice(0, 60) || null;
  if (!UUID_RE.test(id)) return { error: "Invalid member." };
  if (pairId && (!UUID_RE.test(pairId) || pairId === id)) return { error: "Pick someone else as the pair." };
  if (profileId && !UUID_RE.test(profileId)) return { error: "Pick a valid login." };

  const supabase = await createClient();
  const { data: current, error: readErr } = await supabase
    .from("e_board_members")
    .select("id, pair_id")
    .in("id", [id, ...(pairId ? [pairId] : [])]);
  if (readErr) return { error: readErr.message };
  const oldPair = current?.find((m) => m.id === id)?.pair_id ?? null;
  const newPairsOld = pairId ? (current?.find((m) => m.id === pairId)?.pair_id ?? null) : null;

  // Free a login from whoever had it before, so one login maps to one person.
  if (profileId) {
    const { error } = await supabase.from("e_board_members").update({ profile_id: null }).eq("profile_id", profileId).neq("id", id);
    if (error) return { error: error.message };
  }

  // Unpair the old partners on both sides, then pair the new two.
  const clears = [oldPair, newPairsOld].filter((x): x is string => Boolean(x) && x !== id && x !== pairId);
  if (clears.length) {
    const { error } = await supabase.from("e_board_members").update({ pair_id: null }).in("id", clears);
    if (error) return { error: error.message };
  }
  const { error: selfErr } = await supabase.from("e_board_members").update({ pair_id: pairId, pair_name: pairName, profile_id: profileId }).eq("id", id);
  if (selfErr) return { error: selfErr.message };
  if (pairId) {
    const { error } = await supabase.from("e_board_members").update({ pair_id: id, pair_name: null }).eq("id", pairId);
    if (error) return { error: error.message };
  }

  revalidatePath("/eboard/team");
  revalidatePath("/eboard/delegation");
  return { error: null, savedId: id };
}
