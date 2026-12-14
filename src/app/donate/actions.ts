"use server";

import { redirect } from "next/navigation";
import { looksLikeSpam } from "@/lib/formGuard";
import {
  createDonationCheckout,
  MAX_DONATION_CENTS,
  MIN_DONATION_CENTS,
  stripeConfigured,
} from "@/lib/stripe";

export type DonateFormState = { error: string | null };

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://themusiccreative.org";

// Public action: validates the amount, creates a Stripe Checkout Session
// and sends the visitor to Stripe's hosted page. Nothing is stored here;
// the donation is recorded by the webhook once Stripe confirms payment.
export async function startDonation(
  _prev: DonateFormState,
  formData: FormData
): Promise<DonateFormState> {
  if (looksLikeSpam(formData)) return { error: null };
  if (!stripeConfigured()) {
    return { error: "Online donations aren't switched on yet. Check back soon." };
  }

  const preset = (formData.get("amount") as string) || "";
  const custom = ((formData.get("custom_amount") as string) || "").trim();
  const dollars = Number(preset === "custom" ? custom : preset);
  const cents = Math.round(dollars * 100);
  if (!Number.isFinite(cents) || cents < MIN_DONATION_CENTS) {
    return { error: "Enter an amount of at least $1." };
  }
  if (cents > MAX_DONATION_CENTS) {
    return { error: "For gifts over $1,000, email us and we'll set it up with you." };
  }

  const donorName = ((formData.get("name") as string) || "").trim().slice(0, 60) || null;
  const message = ((formData.get("message") as string) || "").trim().slice(0, 300) || null;

  let url: string;
  try {
    url = await createDonationCheckout({ amountCents: cents, donorName, message, siteUrl: SITE_URL });
  } catch (e) {
    console.error("donate: checkout failed:", e instanceof Error ? e.message : e);
    return { error: "Couldn't start checkout. Please try again in a minute." };
  }
  redirect(url);
}
