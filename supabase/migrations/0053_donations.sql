-- 0053: Donations through Stripe Checkout (/donate).
--
-- Rows are written ONLY by the Stripe webhook
-- (src/app/api/stripe/webhook/route.ts) with the service role, after
-- Stripe's signature is verified. There is no insert/update policy, so no
-- browser client can create or change a donation. Owner/admin can read.
-- Numbered 0053 so it never collides with 0052 in PR #8. Safe to re-run.

create table if not exists donations (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text not null unique,
  stripe_payment_intent text,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'usd',
  donor_name text,
  donor_email text,
  message text,
  status text not null default 'paid' check (status in ('paid', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists donations_created_at_idx on donations (created_at desc);

alter table donations enable row level security;

drop policy if exists "owner and admin can read donations" on donations;
create policy "owner and admin can read donations" on donations for select
  using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('owner', 'admin')
    )
  );
