"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canManage, getMyRole } from "@/lib/supabase/role";

// Called once, when an inquiry scrolls into view. Same shared inbox as DJ
// inquiries: read by one of us is read for everyone.
export async function markPartnerInquiryRead(id: string) {
  if (!canManage(await getMyRole()) || !id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("partner_inquiries").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  if (error) return console.error("Failed to mark partner inquiry read:", error.message);
  revalidatePath("/eboard", "layout");
}

export async function deletePartnerInquiry(formData: FormData) {
  if (!canManage(await getMyRole())) return;
  const id = formData.get("id") as string;
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("partner_inquiries").delete().eq("id", id);
  if (error) console.error("Failed to delete partner inquiry:", error.message);
  revalidatePath("/eboard", "layout");
}
