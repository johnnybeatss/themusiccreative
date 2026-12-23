"use client";

import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveFeedVideo } from "./actions";

const BUCKET = "feed-videos";
// Matches the Supabase free-tier global file size cap (Storage Settings).
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_COVER_BYTES = 5 * 1024 * 1024;
const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function VideoUploadForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    const file = formData.get("file") as File | null;
    const cover = formData.get("cover") as File | null;
    const hasCover = Boolean(cover && cover.size > 0);
    const caption = ((formData.get("caption") as string) || "").trim();
    const instagramUrl = (
      (formData.get("instagram_url") as string) || ""
    ).trim();

    if (!file || file.size === 0) return setError("Choose a video file.");
    if (!caption) return setError("Caption is required.");
    if (!instagramUrl) return setError("Instagram link is required.");
    if (!file.type.startsWith("video/")) {
      return setError("That file isn't a video.");
    }
    if (file.size > MAX_FILE_BYTES) {
      return setError("Video is too large — keep it under 50MB.");
    }
    if (hasCover && !COVER_TYPES.includes(cover!.type)) {
      return setError("Cover must be a JPG, PNG, or WebP image.");
    }
    if (hasCover && cover!.size > MAX_COVER_BYTES) {
      return setError("Cover image is too large — keep it under 5MB.");
    }

    setPending(true);
    // Uploaded directly from the browser to Supabase Storage, bypassing
    // Vercel's serverless functions entirely — they hard-cap request
    // bodies at 4.5MB, which any real video file exceeds.
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "mp4";
    const path = `${crypto.randomUUID()}.${ext}`;
    const coverExt = hasCover ? (cover!.type === "image/png" ? "png" : cover!.type === "image/webp" ? "webp" : "jpg") : "";
    const coverPath = hasCover ? `covers/${crypto.randomUUID()}.${coverExt}` : null;

    try {
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type });
      if (uploadError) {
        setError(uploadError.message);
        return;
      }
      if (coverPath) {
        const { error: coverError } = await supabase.storage
          .from(BUCKET)
          .upload(coverPath, cover!, { contentType: cover!.type });
        if (coverError) {
          await supabase.storage.from(BUCKET).remove([path]);
          setError(`Cover upload failed: ${coverError.message}`);
          return;
        }
      }

      const result = await saveFeedVideo({
        storagePath: path,
        caption,
        instagramUrl,
        coverPath,
      });
      if (result.error) {
        // Don't leave orphaned files if the row insert failed.
        await supabase.storage.from(BUCKET).remove(coverPath ? [path, coverPath] : [path]);
        setError(result.error);
        return;
      }

      formRef.current?.reset();
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="hub-form"
    >
      <h2 className="hub-h2">
        Add a video
      </h2>
      <label className="label">
        <span>Video file</span>
        <input
          type="file"
          name="file"
          accept="video/*"
          required
          className="file"
        />
      </label>
      <p className="text-xs text-steel-light">
        Under 50MB, already compressed — an mp4 exported straight from
        Instagram works well.
      </p>
      <label className="label">
        <span>Cover image (optional)</span>
        <input
          type="file"
          name="cover"
          accept="image/jpeg,image/png,image/webp"
          className="file"
        />
      </label>
      <p className="text-xs text-steel-light">
        Shown on the homepage card before the clip plays. Skip it and the
        card uses a frame about 1 second in.
      </p>
      <label className="label">
        <span>Caption</span>
        <input
          type="text"
          name="caption"
          required
          placeholder="e.g. Balcony DJ Set"
          className="field"
        />
      </label>
      <label className="label">
        <span>Instagram link</span>
        <input
          type="url"
          name="instagram_url"
          required
          placeholder="https://www.instagram.com/reel/..."
          className="field"
        />
      </label>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="key key-sm"
      >
        {pending ? "Uploading..." : "Add video"}
      </button>
    </form>
  );
}
