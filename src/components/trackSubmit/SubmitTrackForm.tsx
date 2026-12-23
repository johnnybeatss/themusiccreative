"use client";

import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { normalizeInstagram } from "@/lib/normalizeInstagram";
import { submitTrackSubmission } from "./actions";
import { MUSIC_KINDS } from "@/lib/musicKinds";
import HoneypotFields from "@/components/HoneypotFields";
import { HONEYPOT_FIELD, STARTED_AT_FIELD, looksLikeSpam } from "@/lib/formGuard";

// One form for all music. It lands in the hub's Track Submissions inbox.
const BUCKET = "track-submissions";
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20MB — same cap as the admin uploader

const inputClass = "field";
const labelClass = "label";

export default function SubmitTrackForm({
  onSubmitted,
}: {
  onSubmitted: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    // Bail before uploading anything if it's a bot (src/lib/formGuard.ts).
    if (looksLikeSpam(formData)) {
      formRef.current?.reset();
      onSubmitted();
      return;
    }
    const guard = {
      [HONEYPOT_FIELD]: (formData.get(HONEYPOT_FIELD) as string) || "",
      [STARTED_AT_FIELD]: (formData.get(STARTED_AT_FIELD) as string) || "",
    };
    const file = formData.get("file") as File | null;
    const trackTitle = ((formData.get("track_title") as string) || "").trim();
    const artistName = ((formData.get("artist_name") as string) || "").trim();
    const artistInstagramUrl = normalizeInstagram(
      (formData.get("artist_instagram") as string) || ""
    );
    const appleMusicUrl =
      ((formData.get("apple_music_url") as string) || "").trim() || null;
    const spotifyUrl =
      ((formData.get("spotify_url") as string) || "").trim() || null;

    const kind = (formData.get("kind") as string) || "";
    if (!kind) return setError("Pick what you're submitting.");
    if (!trackTitle) return setError("Title is required.");
    if (!artistName) return setError("Name is required.");
    if (!artistInstagramUrl) return setError("Instagram handle is required.");
    if (!file || file.size === 0) return setError("Choose an audio file.");
    if (!file.type.startsWith("audio/")) {
      return setError("That file isn't audio.");
    }
    if (file.size > MAX_FILE_BYTES) {
      return setError("File is too large — keep it under 20MB.");
    }

    setPending(true);
    let storagePath: string | null = null;
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "mp3";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type });
      if (uploadError) {
        setError(uploadError.message);
        return;
      }
      storagePath = path;

      const result = await submitTrackSubmission({
        storagePath,
        trackTitle,
        artistName,
        artistInstagramUrl,
        appleMusicUrl,
        spotifyUrl,
        kind,
        guard,
      });
      if (result.error) {
        // The server action already removed the orphaned upload.
        setError(result.error);
        return;
      }

      formRef.current?.reset();
      onSubmitted();
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="sheet relative space-y-5"
    >
      <HoneypotFields />
      <fieldset>
        <legend className="label">What is it?</legend>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {MUSIC_KINDS.map((k) => (
            <label
              key={k}
              className="pad"
            >
              <input type="radio" name="kind" value={k} className="sr-only" />
              {k}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={labelClass}>
        <span>Title</span>
        <input
          type="text"
          name="track_title"
          required
          placeholder="Song, beat, or mix name"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        <span>Artist / producer name</span>
        <input
          type="text"
          name="artist_name"
          required
          placeholder="e.g. johnnybeatss"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        <span>Your Instagram</span>
        <input
          type="text"
          name="artist_instagram"
          required
          placeholder="@handle or full profile link"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        <span>Audio file</span>
        <input
          type="file"
          name="file"
          accept="audio/*"
          required
          className="file"
        />
        <span className="mt-1.5 block text-sm font-normal text-steel-light">
          Under 20MB. An mp3 exported from your DAW works well.
        </span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          <span>Spotify link (optional)</span>
          <input
            type="url"
            name="spotify_url"
            placeholder="https://open.spotify.com/..."
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          <span>Apple Music link (optional)</span>
          <input
            type="url"
            name="apple_music_url"
            placeholder="https://music.apple.com/..."
            className={inputClass}
          />
        </label>
      </div>
      {error && <p role="alert" className="font-medium text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="key"
      >
        {pending ? "Uploading..." : "Send it"}
      </button>
    </form>
  );
}
