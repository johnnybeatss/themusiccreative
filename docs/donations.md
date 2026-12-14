# Donations (Stripe Checkout)

Public page: `/donate`. E-Board tab: `/eboard/donations` (owner/admin only).

## How it works
1. A visitor picks an amount ($1 to $1,000) on `/donate`.
2. `startDonation` (src/app/donate/actions.ts) creates a Stripe Checkout Session and redirects to Stripe. Card details never touch this site.
3. Stripe calls `/api/stripe/webhook`. The route checks Stripe's signature, then saves the donation to the `donations` table with the service role. Refunds mark the row `refunded`.
4. Owner/admin see totals and each gift on the Donations tab.

## Setup (one time)
1. **Database:** run `supabase/migrations/0053_donations.sql` in Supabase > SQL Editor.
2. **Stripe keys:** in Vercel > Settings > Environment Variables add
   - `STRIPE_SECRET_KEY` (Stripe > Developers > API keys; use a restricted key with Checkout Sessions write if you prefer)
   - `STRIPE_WEBHOOK_SECRET` (from step 3)
3. **Webhook:** Stripe > Developers > Webhooks > Add endpoint
   - URL: `https://themusiccreative.org/api/stripe/webhook`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`, then redeploy.
4. Test with Stripe test-mode keys and card `4242 4242 4242 4242` before switching to live keys.

Until `STRIPE_SECRET_KEY` is set, `/donate` shows the form but says online donations aren't switched on yet.
