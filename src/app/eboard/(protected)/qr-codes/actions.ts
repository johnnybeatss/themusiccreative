"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { canManage, getMyRole } from "@/lib/supabase/role";
import { isQrDestination, newQrCode } from "@/lib/qrLinks";

export type QrFormState = { error: string | null };

// RLS on qr_links is owner/admin only. The role checks here are for a clean
// message.
export async function createQrLink(_prev: QrFormState, formData: FormData): Promise<QrFormState> {
  if (!canManage(await getMyRole())) return { error: "Only owner/admin accounts can make QR codes." };
  const label = ((formData.get("label") as string) || "").trim();
  const destination = (formData.get("destination") as string) || "";
  if (!label) return { error: "Say where it's going up." };
  if (label.length > 80) return { error: "Keep the name under 80 characters." };
  if (!isQrDestination(destination)) return { error: "Pick a page for it to open." };

  const supabase = await createClient();
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabase.from("qr_links").insert({ code: newQrCode(), label, destination });
    if (!error) {
      revalidatePath("/eboard/qr-codes");
      return { error: null };
    }
    // 23505 = that code is taken. Roll again.
    if (error.code !== "23505") return { error: error.message };
  }
  return { error: "That didn't save. Try again." };
}

export async function updateQrDestination(_prev: QrFormState, formData: FormData): Promise<QrFormState> {
  if (!canManage(await getMyRole())) return { error: "Only owner/admin accounts can change QR codes." };
  const id = (formData.get("id") as string) || "";
  const destination = (formData.get("destination") as string) || "";
  if (!id || !isQrDestination(destination)) return { error: "Pick a page for it to open." };
  const supabase = await createClient();
  const { error } = await supabase.from("qr_links").update({ destination }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/eboard/qr-codes");
  return { error: null };
}

export async function deleteQrLink(formData: FormData) {
  if (!canManage(await getMyRole())) return;
  const id = (formData.get("id") as string) || "";
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("qr_links").delete().eq("id", id);
  if (error) console.error("Failed to delete QR code:", error.message);
  revalidatePath("/eboard/qr-codes");
}
