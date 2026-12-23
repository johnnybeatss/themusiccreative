import AddPanel from "@/components/hub/AddPanel";
import { createClient } from "@/lib/supabase/server";
import { getEffectiveRole, canManage } from "@/lib/supabase/role";
import OpportunityForm from "./OpportunityForm";
import OpportunityListItem from "./OpportunityListItem";

type Opportunity = {
  id: string;
  title: string;
  type: string;
  contact_link: string | null;
  status: string;
  image_url: string | null;
  created_at: string;
  deadline: string | null;
};

async function getOpportunities(): Promise<Opportunity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("opportunities")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load opportunities:", error.message);
    return [];
  }
  return data ?? [];
}

// Same split as the Events admin page: this is the only place opportunities
// get created/edited/deleted. The public /opportunities page reads the same
// table read-only, filtered to postings under 60 days old.
export default async function OpportunitiesAdminPage() {
  const [opportunities, role] = await Promise.all([
    getOpportunities(),
    getEffectiveRole(),
  ]);
  const editable = canManage(role);

  return (
    <div>
      <h1 className="hub-title">
        Opportunities
      </h1>
      <p className="lede mt-4 text-steel-light">
        {editable
          ? "Manage what shows up on the public Opportunities page. Postings with a deadline auto-hide once it passes; others auto-hide 60 days after they're added."
          : "What's currently on the public Opportunities page. Adding, editing, and removing is limited to owner/admin accounts."}
      </p>

      {editable && (
        <AddPanel label="Add an opportunity">
          <OpportunityForm />
        </AddPanel>
      )}

      {opportunities.length === 0 ? (
        <p className="mt-6 text-steel-light">No opportunities yet.</p>
      ) : (
        <div className="rows mt-6">
          {opportunities.map((o) => (
            <OpportunityListItem
              key={o.id}
              opportunity={o}
              editable={editable}
            />
          ))}
        </div>
      )}
    </div>
  );
}
