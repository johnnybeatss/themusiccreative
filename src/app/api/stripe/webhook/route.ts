import { NextResponse, type NextRequest } from "next/server";
import { verifyStripeSignature } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase/serviceClient";

// Stripe webhook. In Stripe > Developers > Webhooks, add an endpoint at
// <site>/api/stripe/webhook listening for checkout.session.completed,
// checkout.session.async_payment_succeeded and charge.refunded, then put
// its signing secret in STRIPE_WEBHOOK_SECRET. Setup: docs/donations.md.

type CheckoutSession = {
  id: string;
  payment_status: string;
  payment_intent: string | null;
  amount_total: number | null;
  currency: string | null;
  customer_details?: { email?: string | null; name?: string | null } | null;
  metadata?: Record<string, string> | null;
};

type Charge = { payment_intent: string | null; refunded: boolean };

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("stripe-webhook: STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  // The signature covers the exact raw body, so check it before parsing.
  const raw = await request.text();
  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), secret)) {
    console.warn("stripe-webhook: rejected delivery with a bad signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: { type: string; data: { object: unknown } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const supabase = createServiceClient();

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const s = event.data.object as CheckoutSession;
    // Delayed payment methods fire "completed" while still unpaid; they
    // are recorded when async_payment_succeeded arrives.
    if (s.payment_status !== "paid" || !s.amount_total) {
      return NextResponse.json({ ok: true, skipped: "unpaid" });
    }
    // Upsert on the session id: Stripe retries deliveries, so the same
    // session can arrive more than once.
    const { error } = await supabase.from("donations").upsert(
      {
        stripe_session_id: s.id,
        stripe_payment_intent: s.payment_intent,
        amount_cents: s.amount_total,
        currency: s.currency ?? "usd",
        donor_name: s.metadata?.donor_name || s.customer_details?.name || null,
        donor_email: s.customer_details?.email ?? null,
        message: s.metadata?.message || null,
      },
      { onConflict: "stripe_session_id", ignoreDuplicates: true }
    );
    if (error) {
      console.error("stripe-webhook: failed to save donation:", error.message);
      // 500 so Stripe retries later.
      return NextResponse.json({ error: "Save failed" }, { status: 500 });
    }
  } else if (event.type === "charge.refunded") {
    const c = event.data.object as Charge;
    if (c.refunded && c.payment_intent) {
      const { error } = await supabase
        .from("donations")
        .update({ status: "refunded" })
        .eq("stripe_payment_intent", c.payment_intent);
      if (error) {
        console.error("stripe-webhook: failed to mark refund:", error.message);
        return NextResponse.json({ error: "Save failed" }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
