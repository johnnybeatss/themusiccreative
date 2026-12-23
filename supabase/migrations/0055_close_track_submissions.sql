-- The homepage music form is gone. This stops anyone from still sending
-- tracks or uploading audio by calling the API directly.
-- Nothing is deleted: past submissions stay in the hub's Track Submissions.
drop policy if exists "anyone can submit track_submissions" on public.track_submissions;
drop policy if exists "anyone can upload track submissions" on storage.objects;
