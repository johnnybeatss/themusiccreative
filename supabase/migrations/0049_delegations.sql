-- Delegation board for /eboard/delegation: who owns what, in priority
-- order. One row = one task assigned to one E-Board member.
--
-- Status is a three-state enum shown as a glowing dot + text label:
--   not_started -> gray, in_progress -> yellow, done -> green.
--
-- Access follows the same owner/admin write pattern as e_board_members and
-- weekly_report_items (see 0025): every signed-in E-Board member can SEE
-- the board, only owner/admin can add, edit, reorder, or delete.

create type delegation_status as enum ('not_started', 'in_progress', 'done');

create table delegations (
  id uuid primary key default gen_random_uuid(),
  assignee_id uuid references e_board_members(id) on delete set null,
  task text not null check (char_length(btrim(task)) between 1 and 200),
  status delegation_status not null default 'not_started',
  sort_order integer not null default 0,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index delegations_sort_order_idx on delegations (sort_order, created_at);

alter table delegations enable row level security;

create policy "authenticated can read delegations" on delegations
  for select using (auth.role() = 'authenticated');

create policy "owner and admin can insert delegations" on delegations
  for insert with check (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('owner', 'admin')
    )
  );

create policy "owner and admin can update delegations" on delegations
  for update using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('owner', 'admin')
    )
  );

create policy "owner and admin can delete delegations" on delegations
  for delete using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('owner', 'admin')
    )
  );

create or replace function public.touch_delegations_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = public;

create trigger delegations_touch_updated_at
  before update on delegations
  for each row execute function public.touch_delegations_updated_at();

-- Saves a full manual order in one atomic call: position in the array
-- becomes sort_order. SECURITY INVOKER (the default) so the update policy
-- above still decides who can do this; an eboard-tier caller updates zero
-- rows. Only display order changes, nothing else on the row.
create or replace function public.reorder_delegations(ordered_ids uuid[])
returns void
language sql
set search_path = public
as $$
  update delegations d
  set sort_order = o.pos
  from unnest(ordered_ids) with ordinality as o(id, pos)
  where d.id = o.id;
$$;

grant execute on function public.reorder_delegations(uuid[]) to authenticated;
