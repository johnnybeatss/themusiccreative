-- Delegation v2: marketing pairs, member self-service, task files, flyer
-- requests, event follow-ups, the weekly meeting task, and tabling quotas.
-- Builds on 0049_delegations.sql.

-- ---------------------------------------------------------------------
-- 1. Roster: pairs and login links
-- ---------------------------------------------------------------------
-- pair_id: each marketing member's helping hand (one per person; set on
-- both sides from the Team admin page).
-- profile_id: links a roster entry to the login that belongs to that
-- person, so members can update their own tasks and log their own
-- tablings. One login per roster entry.
-- pair_name: for a pair who isn't on the Team page (general marketing
-- members). Used only when pair_id is empty.
alter table e_board_members
  add column if not exists pair_id uuid references e_board_members(id) on delete set null,
  add column if not exists pair_name text check (pair_name is null or char_length(btrim(pair_name)) between 1 and 60),
  add column if not exists profile_id uuid unique references profiles(id) on delete set null;

-- Marketing pairs confirmed by the club: David with Blake, Aileen with
-- Sophia. Only fills in pairs nobody has set yet.
update e_board_members set pair_name = 'Blake'
  where name ilike 'david lewis%' and pair_id is null and pair_name is null;
update e_board_members set pair_name = 'Sophia'
  where name ilike 'aileen%' and pair_id is null and pair_name is null;

-- Helpers used by the policies below. SECURITY DEFINER so they can read
-- profiles/e_board_members without tripping RLS recursion (same reason as
-- 0004_fix_profiles_rls_recursion.sql).
create or replace function public.is_manager()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('owner', 'admin'));
$$;

create or replace function public.my_member_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select m.id from e_board_members m where m.profile_id = auth.uid() limit 1;
$$;

grant execute on function public.is_manager() to authenticated;
grant execute on function public.my_member_id() to authenticated;

-- ---------------------------------------------------------------------
-- 2. Tasks: description, kind, event link, privacy
-- ---------------------------------------------------------------------
do $$ begin
  create type delegation_kind as enum ('task', 'flyer_request', 'event_followup', 'meeting');
exception when duplicate_object then null;
end $$;

alter table delegations
  add column if not exists details text check (details is null or char_length(details) <= 2000),
  add column if not exists kind delegation_kind not null default 'task',
  add column if not exists event_id uuid references events(id) on delete cascade,
  add column if not exists is_private boolean not null default false,
  add column if not exists week_of date;

-- Automation never creates the same follow-up or weekly meeting task twice.
create unique index if not exists delegations_event_followup_uniq
  on delegations (event_id, task) where kind = 'event_followup';
create unique index if not exists delegations_meeting_week_uniq
  on delegations (week_of) where kind = 'meeting';

-- Replace the owner/admin-only write policies from 0049.
drop policy if exists "authenticated can read delegations" on delegations;
drop policy if exists "owner and admin can insert delegations" on delegations;
drop policy if exists "owner and admin can update delegations" on delegations;
drop policy if exists "owner and admin can delete delegations" on delegations;

-- Everyone on E-Board sees the board. A private task is visible only to
-- whoever created it, the person it's assigned to, and owners/admins.
drop policy if exists "eboard can read visible delegations" on delegations;
create policy "eboard can read visible delegations" on delegations
  for select using (
    auth.role() = 'authenticated'
    and (
      not is_private
      or created_by = auth.uid()
      or (assignee_id is not null and assignee_id = public.my_member_id())
      or public.is_manager()
    )
  );

-- Any E-Board member can add a task, recorded as theirs.
drop policy if exists "eboard can create delegations" on delegations;
create policy "eboard can create delegations" on delegations
  for insert with check (
    auth.role() = 'authenticated' and created_by = auth.uid()
  );

-- Owners/admins can change anything. Members can change tasks they
-- created or that are assigned to them, and can claim an unassigned task
-- (the row must end up assigned to themselves).
drop policy if exists "eboard can update own or claim delegations" on delegations;
create policy "eboard can update own or claim delegations" on delegations
  for update
  using (
    public.is_manager()
    or created_by = auth.uid()
    or (assignee_id is not null and assignee_id = public.my_member_id())
    or assignee_id is null
  )
  with check (
    public.is_manager()
    or created_by = auth.uid()
    or (assignee_id is not null and assignee_id = public.my_member_id())
  );

drop policy if exists "creator or manager can delete delegations" on delegations;
create policy "creator or manager can delete delegations" on delegations
  for delete using (public.is_manager() or created_by = auth.uid());

-- Priority order stays an owner/admin decision.
create or replace function public.reorder_delegations(ordered_ids uuid[])
returns void
language plpgsql
set search_path = public
as $$
begin
  if not public.is_manager() then
    raise exception 'Only owners and admins can reorder the board';
  end if;
  update delegations d
  set sort_order = o.pos
  from unnest(ordered_ids) with ordinality as o(id, pos)
  where d.id = o.id;
end;
$$;

grant execute on function public.reorder_delegations(uuid[]) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Files on tasks (inspiration, templates, logos, photos)
-- ---------------------------------------------------------------------
create table if not exists delegation_files (
  id uuid primary key default gen_random_uuid(),
  delegation_id uuid not null references delegations(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  content_type text,
  size_bytes integer,
  uploaded_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists delegation_files_task_idx on delegation_files (delegation_id);

alter table delegation_files enable row level security;

-- A file is visible exactly when its task is (the subquery runs under the
-- delegations policies above).
drop policy if exists "read files of visible tasks" on delegation_files;
create policy "read files of visible tasks" on delegation_files
  for select using (exists (select 1 from delegations d where d.id = delegation_id));

drop policy if exists "attach files to visible tasks" on delegation_files;
create policy "attach files to visible tasks" on delegation_files
  for insert with check (
    uploaded_by = auth.uid()
    and exists (select 1 from delegations d where d.id = delegation_id)
  );

drop policy if exists "uploader or manager can remove files" on delegation_files;
create policy "uploader or manager can remove files" on delegation_files
  for delete using (public.is_manager() or uploaded_by = auth.uid());

-- Private bucket: files are shown through short-lived signed URLs made
-- server-side, never public links.
insert into storage.buckets (id, name, public)
  values ('delegation-files', 'delegation-files', false)
  on conflict (id) do nothing;

drop policy if exists "eboard can upload delegation files" on storage.objects;
create policy "eboard can upload delegation files" on storage.objects for insert
  with check (bucket_id = 'delegation-files' and auth.role() = 'authenticated');

drop policy if exists "eboard can read delegation files" on storage.objects;
create policy "eboard can read delegation files" on storage.objects for select
  using (bucket_id = 'delegation-files' and auth.role() = 'authenticated');

drop policy if exists "uploader or manager can delete delegation files" on storage.objects;
create policy "uploader or manager can delete delegation files" on storage.objects for delete
  using (bucket_id = 'delegation-files' and (owner = auth.uid() or public.is_manager()));

-- ---------------------------------------------------------------------
-- 4. Tabling quota
-- ---------------------------------------------------------------------
create table if not exists tabling_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 40),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into tabling_types (name, sort_order) values ('DJ', 1), ('Producer', 2)
  on conflict (name) do nothing;

-- Semester key: '2026-fall'. Spring = Jan-May, Summer = Jun-Jul, Fall = Aug-Dec.
create or replace function public.semester_for(d date)
returns text
language sql immutable
as $$
  select extract(year from d)::int::text || '-' ||
    case when extract(month from d) <= 5 then 'spring'
         when extract(month from d) <= 7 then 'summer'
         else 'fall' end;
$$;

create table if not exists tabling_quotas (
  semester text primary key check (semester ~ '^[0-9]{4}-(spring|summer|fall)$'),
  required smallint not null default 2 check (required between 0 and 10),
  updated_at timestamptz not null default now()
);

create table if not exists tabling_logs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references e_board_members(id) on delete cascade,
  type_id uuid not null references tabling_types(id),
  tabled_on date not null,
  semester text generated always as (public.semester_for(tabled_on)) stored,
  event_name text check (event_name is null or char_length(event_name) <= 120),
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists tabling_logs_semester_idx on tabling_logs (semester, member_id);

alter table tabling_types enable row level security;
alter table tabling_quotas enable row level security;
alter table tabling_logs enable row level security;

drop policy if exists "eboard can read tabling types" on tabling_types;
create policy "eboard can read tabling types" on tabling_types
  for select using (auth.role() = 'authenticated');
drop policy if exists "manager can add tabling types" on tabling_types;
create policy "manager can add tabling types" on tabling_types
  for insert with check (public.is_manager());
drop policy if exists "manager can update tabling types" on tabling_types;
create policy "manager can update tabling types" on tabling_types
  for update using (public.is_manager());

drop policy if exists "eboard can read tabling quotas" on tabling_quotas;
create policy "eboard can read tabling quotas" on tabling_quotas
  for select using (auth.role() = 'authenticated');
drop policy if exists "manager can set tabling quotas" on tabling_quotas;
create policy "manager can set tabling quotas" on tabling_quotas
  for insert with check (public.is_manager());
drop policy if exists "manager can change tabling quotas" on tabling_quotas;
create policy "manager can change tabling quotas" on tabling_quotas
  for update using (public.is_manager());

drop policy if exists "eboard can read tabling logs" on tabling_logs;
create policy "eboard can read tabling logs" on tabling_logs
  for select using (auth.role() = 'authenticated');
-- Members log their own tablings; owners/admins can log for anyone.
drop policy if exists "log own tabling or manager" on tabling_logs;
create policy "log own tabling or manager" on tabling_logs
  for insert with check (
    created_by = auth.uid()
    and (public.is_manager() or member_id = public.my_member_id())
  );
drop policy if exists "remove own tabling log or manager" on tabling_logs;
create policy "remove own tabling log or manager" on tabling_logs
  for delete using (public.is_manager() or created_by = auth.uid());

-- ---------------------------------------------------------------------
-- 5. Board settings (weekly meeting day and who calls it)
-- ---------------------------------------------------------------------
create table if not exists eboard_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table eboard_settings enable row level security;

drop policy if exists "eboard can read settings" on eboard_settings;
create policy "eboard can read settings" on eboard_settings
  for select using (auth.role() = 'authenticated');
drop policy if exists "manager can add settings" on eboard_settings;
create policy "manager can add settings" on eboard_settings
  for insert with check (public.is_manager());
drop policy if exists "manager can change settings" on eboard_settings;
create policy "manager can change settings" on eboard_settings
  for update using (public.is_manager());

-- Meetings are on Mondays, called by Jayden (matched by name on the roster;
-- change it from the Delegation page if this finds the wrong person).
insert into eboard_settings (key, value)
  select 'meeting', jsonb_build_object(
    'day', 'monday',
    'caller_id', (select id from e_board_members where name ilike 'jayden%' or name ilike 'jaden%' order by sort_order limit 1)
  )
  on conflict (key) do nothing;

-- ---------------------------------------------------------------------
-- 6. Automation, run when the board loads
-- ---------------------------------------------------------------------
-- Creates (once each):
--   - "Call this week's meeting" for the current week, assigned to the
--     meeting caller.
--   - Three follow-up tasks for every event that ended in the last 14
--     days: footage, recap edit, recap post. Unassigned until claimed.
-- SECURITY DEFINER because these rows are created by the system, not by
-- whoever happens to open the page.
create or replace function public.ensure_delegation_automations()
returns void
language plpgsql security definer set search_path = public
as $$
declare
  s jsonb;
  this_week date := date_trunc('week', (now() at time zone 'America/New_York'))::date;
  next_order integer;
  ev record;
begin
  if auth.role() <> 'authenticated' then
    return;
  end if;

  select coalesce(max(sort_order), 0) into next_order from delegations;

  select value into s from eboard_settings where key = 'meeting';
  if s is not null then
    insert into delegations (task, details, kind, week_of, assignee_id, status, sort_order)
    values (
      'Call this week''s meeting',
      'Meetings are on ' || initcap(coalesce(s->>'day', 'monday')) || 's. Confirm the time and remind E-Board.',
      'meeting', this_week, nullif(s->>'caller_id', '')::uuid, 'not_started', next_order + 1
    )
    on conflict (week_of) where kind = 'meeting' do nothing;
    next_order := next_order + 1;
  end if;

  for ev in
    select id, name from events
    where date < now() and date >= now() - interval '14 days'
  loop
    insert into delegations (task, details, kind, event_id, status, sort_order)
    values
      ('Upload the footage from ' || ev.name, 'Drop the Drive link in this task so editing can start.', 'event_followup', ev.id, 'not_started', next_order + 1),
      ('Edit the recap video for ' || ev.name, 'Use the uploaded footage.', 'event_followup', ev.id, 'not_started', next_order + 2),
      ('Design the recap post for ' || ev.name, 'Use the brand kit on the E-Board.', 'event_followup', ev.id, 'not_started', next_order + 3)
    on conflict (event_id, task) where kind = 'event_followup' do nothing;
    next_order := next_order + 3;
  end loop;
end;
$$;

grant execute on function public.ensure_delegation_automations() to authenticated;

-- ---------------------------------------------------------------------
-- 7. Live updates: the board refreshes when tasks change
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'delegations'
     ) then
    alter publication supabase_realtime add table delegations;
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tabling_logs'
     ) then
    alter publication supabase_realtime add table tabling_logs;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 8. Starting tasks: the open items from the November club plan
-- ---------------------------------------------------------------------
-- Only on an empty board, so re-running never duplicates or overwrites
-- anything members have added. Unassigned and not started until someone
-- claims them.
do $$
begin
  if not exists (select 1 from delegations) then
    insert into delegations (task, details, status, sort_order) values
      ('Get a quote for the first TMC shirt',
       'Ask Vertigo Print Lab what a physical sample costs and what they''d charge for 12, 24 and 50 shirts with a front and back print. Attach the quote so the board can compare screen print with DTF.',
       'not_started', 1),
      ('Ask Miami Bridge about hosting the youth music workshop',
       'Find out whether Miami Bridge''s recreation team is interested in a two-hour session where students make a track and DJ it. Record their response, the age range, group size and available equipment. Host and date are still open.',
       'not_started', 2),
      ('Set up the next monthly E-Board meeting',
       'Confirm a coordinator, a backup and a 30-minute slot. Send a private recurring invite. Put the shirt quote and Miami Bridge response on the first agenda.',
       'not_started', 3),
      ('Work out who covers food at the next studio camp',
       'Review one camp''s Posh payout, studio costs and food receipt. Record what the club covered, what someone paid personally and who agrees to cover refreshments next time.',
       'not_started', 4);
  end if;
end $$;
