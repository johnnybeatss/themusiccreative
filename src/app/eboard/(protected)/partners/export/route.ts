import { fetchAllRows } from "@/lib/dbAggregates";
import { buildXlsxResponse } from "@/lib/exportXlsx";
import { createClient } from "@/lib/supabase/server";
import { canManage, getMyRole } from "@/lib/supabase/role";

export async function GET() {
  if (!canManage(await getMyRole())) return new Response("Forbidden", { status: 403 });
  const supabase = await createClient();
  const { data, error } = await fetchAllRows(() => supabase.from("partner_inquiries").select("*").order("created_at", { ascending: false }));
  if (error) return new Response(error.message, { status: 500 });
  return buildXlsxResponse(
    data.map((q) => ({
      Submitted: new Date(q.created_at).toLocaleString("en-US", { timeZone: "America/New_York" }),
      Organization: q.organization,
      Type: q.kind,
      Name: q.name,
      Email: q.email,
      Link: q.link ?? "",
      Message: q.message,
    })),
    "partner-inquiries.xlsx"
  );
}
