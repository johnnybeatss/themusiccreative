-- Retire Spotlight Battles. The site no longer has any battle pages, so this
-- stops the database from opening a new one every Monday and stops anyone
-- entering one by calling the API directly.
--
-- Nothing is deleted: past battles, entries, votes and audio all stay.

-- 1. Stop the every-minute schedule job from 0039.
select cron.unschedule(jobid) from cron.job where jobname = 'spotlight-battle-schedule';

-- 2. Close whatever is still open.
update public.beat_battles set status = 'closed' where status <> 'closed';

-- 3. No more public entries or battle uploads.
drop policy if exists "anyone can enter an open battle" on public.battle_entries;
drop policy if exists "anyone can upload battle entries" on storage.objects;
