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
