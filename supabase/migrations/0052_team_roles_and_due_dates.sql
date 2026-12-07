-- Team roles, task roles and due dates (2026-12-06, David).
--
-- Roles: Marketing, Event Coordinator, Flyers, Operations. A member has at
-- most one; a task is tagged with the role whose work it is. A task is
-- still owned by exactly ONE person (assignee_id) — the role never fans a
-- task out to several people. Login access levels (owner/admin/eboard) are
-- unchanged; roles organise the work, they don't grant access.
--
-- Safe to re-run.

alter table e_board_members
  add column if not exists area text
    check (area is null or area in ('marketing', 'event_coordinator', 'flyers', 'operations'));

alter table delegations
  add column if not exists area text
    check (area is null or area in ('marketing', 'event_coordinator', 'flyers', 'operations')),
  add column if not exists due_on date;

create index if not exists delegations_area_idx on delegations (area);
create index if not exists delegations_due_on_idx on delegations (due_on) where due_on is not null;

-- Flyer requests belong to Flyers.
update delegations set area = 'flyers' where kind = 'flyer_request' and area is null;

-- The weekly team call is on Wednesdays (daytime), not Mondays.
update eboard_settings
  set value = jsonb_set(value, '{day}', '"wednesday"'), updated_at = now()
  where key = 'meeting';

-- Real open items, unassigned and not started until someone claims them.
-- Each is added only if a task with the same name isn't already there.
do $$
declare
  next_order integer;
begin
  select coalesce(max(sort_order), 0) into next_order from delegations;

  if not exists (select 1 from delegations where task = 'First GBM of the semester') then
    next_order := next_order + 1;
    insert into delegations (task, details, area, due_on, status, sort_order)
    values ('First GBM of the semester',
            'General body meetings are monthly, at the start of the month. This is the first one.',
            'event_coordinator', date '2027-01-19', 'not_started', next_order);
  end if;

  if not exists (select 1 from delegations where task = 'ASCAP meeting') then
    next_order := next_order + 1;
    insert into delegations (task, area, status, sort_order)
    values ('ASCAP meeting', 'operations', 'not_started', next_order);
  end if;

  if not exists (select 1 from delegations where task = 'Brand kit meeting') then
    next_order := next_order + 1;
    insert into delegations (task, area, status, sort_order)
    values ('Brand kit meeting', 'marketing', 'not_started', next_order);
  end if;

  if not exists (select 1 from delegations where task = 'Semester tape') then
    next_order := next_order + 1;
    insert into delegations (task, details, area, status, sort_order)
    values ('Semester tape', 'Due at the end of the semester.', 'operations', 'not_started', next_order);
  end if;
end $$;
