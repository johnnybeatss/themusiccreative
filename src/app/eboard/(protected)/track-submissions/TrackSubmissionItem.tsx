"use client";

import { useEffect, useRef, useState } from "react";
import { markTrackSubmissionRead } from "./actions";
import DeleteSubmissionButton from "./DeleteSubmissionButton";
import StreamingEmbedButtons from "@/components/StreamingEmbedButtons";
import { Instagram } from "lucide-react";

export type TrackSubmission = {
  id: string;
  track_title: string;
  artist_name: string;
  artist_instagram_url: string;
  spotify_url: string | null;
  apple_music_url: string | null;
  storage_path: string;
  audio_url: string | null;
  read_at: string | null;
  featured_at: string | null;
  kind: string | null;
  created_at: string;
};

// Marks itself read the moment it scrolls into view — same
// IntersectionObserver pattern as TeamApplicationItem/JoinSubmissionItem/
// DjInquiryItem. Shared team-inbox model: once anyone's seen it, it's read
// for every owner/admin.
export default function TrackSubmissionItem({
  submission: s,
}: {
  submission: TrackSubmission;
}) {
  const [read, setRead] = useState(!!s.read_at);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (read) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRead(true);
          markTrackSubmissionRead(s.id);
          observer.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [read, s.id]);

  return (
    <li
      ref={ref}
      className="row"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xl font-medium">
            {s.track_title}{" "}
            <span className="font-normal text-steel-light">
              — {s.artist_name}
            </span>
          </p>
          {s.kind && (
            <span className="tag">
              {s.kind}
            </span>
          )}
          {!read && (
            <span className="tag tag-new">
              New
            </span>
          )}
          {s.featured_at && (
            <span className="tag">
              Featured
            </span>
          )}
        </div>
        <p className="text-xs text-steel-light">
          {new Date(s.created_at).toLocaleString()}
        </p>
      </div>

      <a
        href={s.artist_instagram_url}
        target="_blank"
        rel="noreferrer"
        className="act mt-1"
      >
        <Instagram size={16} />
        {s.artist_instagram_url}
      </a>

      <StreamingEmbedButtons
        appleMusicUrl={s.apple_music_url}
        spotifyUrl={s.spotify_url}
        className="mt-2"
      />

      {s.audio_url ? (
        <audio controls src={s.audio_url} className="mt-3 w-full" preload="none" />
      ) : (
        <p className="mt-2 text-xs text-steel-light">
          Couldn&apos;t generate a preview link for the uploaded file — try
          refreshing the page.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <DeleteSubmissionButton
          id={s.id}
          trackTitle={s.track_title}
          storagePath={s.storage_path}
        />
      </div>
    </li>
  );
}
