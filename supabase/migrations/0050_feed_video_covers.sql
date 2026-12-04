-- Optional cover image for each homepage feed video. Without one, the card
-- shows whatever frame the browser paints first, which is often a black
-- fade-in, a title slate, or nothing at all on iOS low-power mode.
-- Stored in the same public feed-videos bucket under covers/.
alter table feed_videos add column if not exists cover_path text;
