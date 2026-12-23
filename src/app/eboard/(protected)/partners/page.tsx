import { redirect } from "next/navigation";
import Pagination from "@/components/Pagination";
import { lastPage, pageRange, parsePage } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";
import { canManage, getEffectiveRole } from "@/lib/supabase/role";
import PartnerItem, { type PartnerInquiry } from "./PartnerItem";

export default async function PartnerInquiriesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = parsePage((await searchParams).page);
  if (!canManage(await getEffectiveRole())) {
    return (
      <div>
        <h1 className="hub-title">Partner inquiries</h1>
        <p className="mt-6 text-steel-light">Partner inquiries are restricted to owner/admin accounts.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("partner_inquiries")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(...pageRange(page));
  if (error) console.error("Failed to load partner inquiries:", error.message);
  const total = count ?? 0;
  if (!error && page > lastPage(total)) redirect(`/eboard/partners?page=${lastPage(total)}`);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="hub-title">Partner inquiries</h1>
        {total > 0 && (
          <a href="/eboard/partners/export" className="key key-navy key-sm">
            Export to Excel
          </a>
        )}
      </div>
      <p className="lede mt-4 text-steel-light">Studios, brands, venues and artists who wrote in from the Work with us page. New ones are marked read as you scroll past them.</p>
      {error ? (
        <p className="mt-8 border-l-4 border-red-400 pl-4">This inbox needs a quick database update first. Run 0056_reminders_qr_partners.sql in Supabase, then refresh.</p>
      ) : total === 0 ? (
        <p className="mt-6 text-steel-light">Nobody&apos;s written in yet. Send people to themusiccreative.org/partners.</p>
      ) : (
        <ul className="rows mt-6">
          {((data ?? []) as PartnerInquiry[]).map((q) => (
            <PartnerItem key={q.id} inquiry={q} />
          ))}
        </ul>
      )}
      <Pagination basePath="/eboard/partners" page={page} total={total} />
    </div>
  );
}
