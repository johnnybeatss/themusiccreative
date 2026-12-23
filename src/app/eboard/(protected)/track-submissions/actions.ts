"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyRole, canManage } from "@/lib/supabase/role";

const SUBMISSIONS_BUCKET = "track-submissions";

// RLS (0029_track_submissions.sql) also restricts these to owner/admin —
// same defense-in-depth pattern as team_applications/join_submissions.

export async function deleteTrackSubmission(formData: FormData) {
  if (!canManage(await getMyRole())) return;

  const id = formData.get("id") as string;
  const storagePath = formData.get("storage_path") as string;
  if (!id) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("track_submissions")
    .delete()
    .eq("id", id);
  if (error) {
    console.error("Failed to delete track submission:", error.message);
    return;
  }

  if (storagePath) {
    const { error: storageError } = await supabase.storage
      .from(SUBMISSIONS_BUCKET)
      .remove([storagePath]);
    if (storageError) {
      console.error(
        "Failed to delete submission audio file:",
        storageError.message
      );
    }
  }

  revalidatePath("/eboard/track-submissions");
}

// Called directly from TrackSubmissionItem's IntersectionObserver, not a
// form — same pattern as markTeamApplicationRead.
export async function markTrackSubmissionRead(id: string) {
  if (!canManage(await getMyRole())) return;
  if (!id) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("track_submissions")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  if (error) {
    console.error("Failed to mark track submission read:", error.message);
    return;
  }

  revalidatePath("/eboard", "layout");
}

// Shortlists a submission into a Spotlight Battle (0037_spotlight_battles.sql)
// — replaces the old Instagram Story bracket: the community votes on the
// site, and the winner is crowned on /eboard/battles. Copies the audio into the battle-entries bucket so the entry
// keeps playing even if the submission is later deleted. Added pre-approved
// (E-Board is the one picking it).
export async function addSubmissionToBattle(formData: FormData) {
  if (!canManage(await getMyRole())) return;

  const id = formData.get("id") as string;
  const battleId = formData.get("battle_id") as string;
  if (!id || !battleId) return;

  const supabase = await createClient();
  const [{ data: sub }, { data: battle }] = await Promise.all([
    supabase
      .from("track_submissions")
      .select("storage_path, track_title, artist_name, artist_instagram_url, apple_music_url, spotify_url, kind")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("beat_battles").select("status").eq("id", battleId).maybeSingle(),
  ]);
  if (!sub?.storage_path || !battle || battle.status === "closed") return;

  const { data: file, error: downloadError } = await supabase.storage
    .from(SUBMISSIONS_BUCKET)
    .download(sub.storage_path);
  if (downloadError || !file) {
    console.error("Failed to download submission audio:", downloadError?.message);
    return;
  }
  const ext = sub.storage_path.split(".").pop() || "mp3";
  const newPath = `${battleId}/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from("battle-entries")
    .upload(newPath, file, { contentType: file.type || "audio/mpeg" });
  if (uploadError) {
    console.error("Failed to copy audio into battle:", uploadError.message);
    return;
  }

  const now = new Date().toISOString();
  const { error: insertError } = await supabase.from("battle_entries").insert({
    battle_id: battleId,
    storage_path: newPath,
    producer_name: sub.artist_name,
    beat_title: sub.track_title,
    producer_instagram_url: sub.artist_instagram_url,
    apple_music_url: sub.apple_music_url,
    spotify_url: sub.spotify_url,
    kind: sub.kind,
    source_submission_id: id,
    approved_at: now,
    read_at: now,
  });
  if (insertError) {
    // 23505 = already in this battle; clean up the copied file either way.
    if (insertError.code !== "23505") {
      console.error("Failed to add submission to battle:", insertError.message);
    }
    await supabase.storage.from("battle-entries").remove([newPath]);
    return;
  }

  await supabase.from("track_submissions").update({ read_at: now }).eq("id", id).is("read_at", null);
  revalidatePath("/eboard/track-submissions");
  revalidatePath("/eboard/battles");
  revalidatePath(`/battles/${battleId}`);
}
