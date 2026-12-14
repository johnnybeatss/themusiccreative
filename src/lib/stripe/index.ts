import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Minimal Stripe REST client. Two calls only (create a Checkout Session,
// verify a webhook), so no SDK dependency. Docs:
// https://docs.stripe.com/api/checkout/sessions/create
// https://docs.stripe.com/webhooks#verify-manually

export const MIN_DONATION_CENTS = 100; // $1
export const MAX_DONATION_CENTS = 100_000; // $1,000
export const PRESET_DOLLARS = [5, 10, 25, 50] as const;

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export async function createDonationCheckout(opts: {
  amountCents: number;
  donorName: string | null;
  message: string | null;
  siteUrl: string;
}): Promise<string> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");

  const body = new URLSearchParams({
    mode: "payment",
    submit_type: "donate",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(opts.amountCents),
    "line_items[0][price_data][product_data][name]":
      "Donation to The Music Creative @ FIU",
    success_url: `${opts.siteUrl}/donate/thanks?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${opts.siteUrl}/donate`,
  });
  if (opts.donorName) body.set("metadata[donor_name]", opts.donorName);
  if (opts.message) body.set("metadata[message]", opts.message);

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    cache: "no-store",
  });
  const json = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !json.url) {
    throw new Error(json.error?.message ?? `Stripe returned ${res.status}`);
  }
  return json.url;
}

// Stripe-Signature: "t=<unix>,v1=<hex HMAC-SHA256 of `${t}.${rawBody}`>"
// (there can be more than one v1). Rejects anything older than 5 minutes.
export function verifyStripeSignature(
  raw: string,
  header: string | null,
  secret: string,
  toleranceSec = 300
): boolean {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || sigs.length === 0) return false;
  const ts = Number(t);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > toleranceSec) return false;

  const expected = createHmac("sha256", secret).update(`${t}.${raw}`, "utf8").digest();
  return sigs.some((s) => {
    const got = Buffer.from(s, "hex");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}
