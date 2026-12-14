import { createClient } from "@/lib/supabase/server";
import { getEffectiveRole, canManage } from "@/lib/supabase/role";

type Donation = {
  id: string;
  amount_cents: number;
  currency: string;
  donor_name: string | null;
  donor_email: string | null;
  message: string | null;
  status: "paid" | "refunded";
  created_at: string;
};

function money(cents: number, currency = "usd") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
}

export default async function DonationsPage() {
  const role = await getEffectiveRole();
  const header = (
    <>
      <h1 className="font-display text-3xl tracking-wide text-ivory">DONATIONS</h1>
      <div className="mt-2 h-1 w-16 bg-gold" />
    </>
  );

  // RLS (0053_donations.sql) already limits reads to owner/admin.
  if (!canManage(role)) {
    return (
      <div>
        {header}
        <p className="mt-6 text-steel-light">Donations are restricted to owner/admin accounts.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donations")
    .select("id, amount_cents, currency, donor_name, donor_email, message, status, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return (
      <div>
        {header}
        <p className="mt-6 text-steel-light">
          Donations aren&apos;t set up yet. Run <code>supabase/migrations/0053_donations.sql</code> in
          the Supabase SQL editor. ({error.message})
        </p>
      </div>
    );
  }

  const rows = (data ?? []) as Donation[];
  const paid = rows.filter((d) => d.status === "paid");
  const total = paid.reduce((sum, d) => sum + d.amount_cents, 0);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const thisMonth = paid
    .filter((d) => new Date(d.created_at) >= monthStart)
    .reduce((sum, d) => sum + d.amount_cents, 0);

  return (
    <div>
      {header}
      <p className="mt-4 text-sm text-steel-light">
        Gifts made on the public /donate page. Recorded automatically once Stripe confirms payment.
      </p>

      <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
        {[
          ["Total raised", money(total)],
          ["This month", money(thisMonth)],
          ["Donations", String(paid.length)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-navy-800 bg-navy-900 p-4">
            <p className="text-xs uppercase tracking-wide text-steel-light">{label}</p>
            <p className="mt-1 text-xl font-semibold text-ivory">{value}</p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-steel-light">No donations yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((d) => (
            <li key={d.id} className="rounded-xl border border-navy-800 bg-navy-900 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-ivory">
                  {money(d.amount_cents, d.currency)}{" "}
                  <span className="font-normal text-steel-light">from {d.donor_name || "Anonymous"}</span>
                </p>
                <p className="text-xs text-steel-light">
                  {new Date(d.created_at).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" })}
                  {d.status === "refunded" && <span className="ml-2 font-semibold text-red-400">Refunded</span>}
                </p>
              </div>
              {d.donor_email && <p className="mt-1 text-xs text-steel-light">{d.donor_email}</p>}
              {d.message && <p className="mt-2 text-sm text-ivory">&ldquo;{d.message}&rdquo;</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
