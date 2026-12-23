import { getMyProfile } from "@/lib/supabase/role";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const profile = await getMyProfile();

  return (
    <div>
      <h1 className="font-display text-3xl text-ivory">
        My profile
      </h1>
      <p className="mt-4 text-sm text-steel-light">
        Set the name other E-Board members see next to things you post.
      </p>
      <ProfileForm currentName={profile?.displayName ?? null} />
    </div>
  );
}
