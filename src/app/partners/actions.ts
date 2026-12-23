"use server";

import { createClient } from "@/lib/supabase/server";
import { checkLengths, isValidEmail, looksLikeSpam } from "@/lib/formGuard";
import { recordQrResult } from "@/lib/qrLinks";
import { PARTNER_KINDS } from "./kinds";

export type PartnerFormState = { error: string | null };

// Public insert only, same as /dj-booking. RLS (0056) lets anyone send one
// and only owner/admin read them.
export async function submitPartnerInquiry(_prev: PartnerFormState, formData: FormData): Promise<PartnerFormState> {
  // Bots get a fake success and nothing is saved (src/lib/formGuard.ts).
  if (looksLikeSpam(formData)) return { error: null };
  const read = (key: string) => ((formData.get(key) as string) || "").trim();
  const name = read("name");
  const organization = read("organization");
  const email = read("email");
  const kind = read("kind");
  const link = read("link") || null;
  const message = read("message");

  if (!name || !organization || !email || !message) return { error: "Fill in your name, who you're with, your email and what you have in mind." };
  if (!PARTNER_KINDS.some((k) => k.value === kind)) return { error: "Pick what you are: studio, brand, venue, artist or something else." };
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };
  const tooLong = checkLengths({ "Your name": [name, 120], "Who you're with": [organization, 160], Link: [link, 500], "Your message": [message, 3000] });
  if (tooLong) return { error: tooLong };

  const supabase = await createClient();
  const { error } = await supabase.from("partner_inquiries").insert({ name, organization, email, kind, link, message });
  if (error) {
    console.error("Partner inquiry failed:", error.message);
    return { error: "That didn't send. Try again, or DM @themusiccreativefiu on Instagram." };
  }
  await recordQrResult("partner");
  return { error: null };
}
