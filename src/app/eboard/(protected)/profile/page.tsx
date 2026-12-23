import { getMyProfile } from "@/lib/supabase/role";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const profile = await getMyProfile();

  return (
    <div>
      <h1 className="hub-title">
        My profile
      </h1>
      <p className="lede mt-4 text-steel-light">
        Set the name other E-Board members see next to things you post.
      </p>
      <ProfileForm currentName={profile?.displayName ?? null} />
    </div>
  );
}
