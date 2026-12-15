-- 0053: close the "claim" loophole from 0051.
--
-- The update policy's WITH CHECK accepts `created_by = auth.uid()`, and
-- nothing stopped a member from writing created_by themselves. So any
-- E-Board login could rewrite created_by on an unassigned task (or one
-- assigned to them), become its "creator", then edit, delete or hide it,
-- and could change sort_order directly, skipping the owner/admin-only
-- reorder_delegations().
--
-- Fix: only owners/admins may change created_by or sort_order on an
-- existing task. Everything the app does as a member (status, claim,
-- details) is unaffected. Safe to re-run.

create or replace function public.guard_delegation_owner_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Only signed-in app users are limited. Service-role jobs, the SQL editor
  -- and FK cascades (deleting a login sets created_by to null) pass.
  if coalesce(auth.role(), '') <> 'authenticated' or public.is_manager() then
    return new;
  end if;
  if new.created_by is distinct from old.created_by then
    raise exception 'Only owners and admins can change who created a task';
  end if;
  if new.sort_order is distinct from old.sort_order then
    raise exception 'Only owners and admins can reorder the board';
  end if;
  return new;
end;
$$;

drop trigger if exists delegations_guard_owner_fields on delegations;
create trigger delegations_guard_owner_fields
  before update on delegations
  for each row execute function public.guard_delegation_owner_fields();
