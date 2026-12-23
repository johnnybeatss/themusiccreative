-- RSVP reminder emails, trackable QR codes, and the partners page inbox.
-- Only adds things, so it's safe to run before or after the site goes live.
-- Safe to run twice.

-- 1. RSVP reminders -----------------------------------------------------
-- When the day-before email went out. src/app/api/cron/event-reminders sets
-- it before sending, so a job that runs twice can't email anyone twice.
alter table public.event_rsvps add column if not exists reminder_sent_at timestamptz;
create index if not exists event_rsvps_event_id_idx on public.event_rsvps (event_id);

-- 2. QR codes -----------------------------------------------------------
-- /go/<code> sends people to `destination`, a page on this site. The code is
-- what's printed, so the destination can change after flyers go up.
create table if not exists public.qr_links (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9]{4,16}$'),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  destination text not null check (destination ~ '^/([a-z0-9][a-z0-9/_-]*)?$'),
  created_at timestamptz not null default now()
);

-- One row per scan, and per form filled out by someone who scanned. No names,
-- no IPs, nothing about the person: only which code, what happened and when.
create table if not exists public.qr_hits (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.qr_links(id) on delete cascade,
  kind text not null check (kind in ('scan', 'join', 'rsvp', 'partner')),
  created_at timestamptz not null default now()
);
create index if not exists qr_hits_link_idx on public.qr_hits (link_id, kind);

alter table public.qr_links enable row level security;
alter table public.qr_hits enable row level security;

-- The public side (/go and the forms) uses the service role, so there are no
-- public policies here: nobody can read the codes or fake the counts.
drop policy if exists "owner and admin can manage qr_links" on public.qr_links;
create policy "owner and admin can manage qr_links" on public.qr_links
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')));

drop policy if exists "owner and admin can read qr_hits" on public.qr_hits;
create policy "owner and admin can read qr_hits" on public.qr_hits
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')));

-- Totals per code, counted here because the API stops at 1,000 rows. Runs
-- with the caller's own permissions (security invoker).
create or replace function public.qr_link_stats()
returns table (link_id uuid, scans bigint, joins bigint, rsvps bigint, partners bigint, last_scan timestamptz)
language sql
stable
set search_path = public
as $$
  select h.link_id,
         count(*) filter (where h.kind = 'scan'),
         count(*) filter (where h.kind = 'join'),
         count(*) filter (where h.kind = 'rsvp'),
         count(*) filter (where h.kind = 'partner'),
         max(h.created_at) filter (where h.kind = 'scan')
  from qr_hits h
  group by h.link_id;
$$;

-- 3. Partner inquiries --------------------------------------------------
-- Same setup as dj_inquiries: anyone can send one, only owner/admin can read.
create table if not exists public.partner_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  organization text not null check (char_length(organization) between 1 and 160),
  email text not null check (char_length(email) between 3 and 254),
  kind text not null check (kind in ('studio', 'brand', 'venue', 'artist', 'other')),
  link text check (char_length(link) <= 500),
  message text not null check (char_length(message) between 1 and 3000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

alter table public.partner_inquiries enable row level security;

drop policy if exists "anyone can submit partner_inquiries" on public.partner_inquiries;
create policy "anyone can submit partner_inquiries" on public.partner_inquiries
  for insert with check (read_at is null);

drop policy if exists "owner and admin can read partner_inquiries" on public.partner_inquiries;
create policy "owner and admin can read partner_inquiries" on public.partner_inquiries
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')));

drop policy if exists "owner and admin can update partner_inquiries" on public.partner_inquiries;
create policy "owner and admin can update partner_inquiries" on public.partner_inquiries
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')));

drop policy if exists "owner and admin can delete partner_inquiries" on public.partner_inquiries;
create policy "owner and admin can delete partner_inquiries" on public.partner_inquiries
  for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')));
