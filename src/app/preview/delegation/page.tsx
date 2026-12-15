import { notFound } from "next/navigation";
import DelegationBoard from "@/components/delegation/DelegationBoard";
import type { DelegationRow } from "@/lib/delegations";
import PreviewBanner from "../PreviewBanner";

// Local dev preview of /eboard/delegation with the November club plan's open items. 404s in
// production builds. Changes here stay in the browser; the real page saves
// through the Server Actions in eboard/(protected)/delegation/actions.ts.
// Open items from the November club plan. Owners, dates and progress stay
// open until confirmed.
const SAMPLE: DelegationRow[] = [
  { id: "nov-shirt-quote", task: "Get a quote for the first TMC shirt", details: "Ask Vertigo Print Lab what a physical sample costs and what they'd charge for 12, 24 and 50 shirts with a front and back print. Attach the quote so the board can compare screen print with DTF.", status: "not_started", sort_order: 1, assignee: null },
  { id: "nov-miami-bridge", task: "Ask Miami Bridge about hosting the youth music workshop", details: "Find out whether Miami Bridge's recreation team is interested in a two-hour session where students make a track and DJ it. Record their response, the age range, group size and available equipment. Host and date are still open.", status: "not_started", sort_order: 2, assignee: null },
  { id: "nov-eboard-meeting", task: "Set up the next monthly E-Board meeting", details: "Confirm a coordinator, a backup and a 30-minute slot. Send a private recurring invite. Put the shirt quote and Miami Bridge response on the first agenda.", status: "not_started", sort_order: 3, assignee: null },
  { id: "gbm-first", task: "First GBM of the semester", details: "General body meetings are monthly, at the start of the month. This is the first one.", status: "not_started", sort_order: 5, assignee: null, area: "event_coordinator", dueOn: "2027-01-19" },
  { id: "ascap-meeting", task: "ASCAP meeting", status: "not_started", sort_order: 6, assignee: null, area: "operations" },
  { id: "brand-kit-meeting", task: "Brand kit meeting", status: "not_started", sort_order: 7, assignee: null, area: "marketing" },
  { id: "semester-tape", task: "Semester tape", details: "Due at the end of the semester.", status: "not_started", sort_order: 8, assignee: null, area: "operations" },
  { id: "nov-camp-food", task: "Work out who covers food at the next studio camp", details: "Review one camp's Posh payout, studio costs and food receipt. Record what the club covered, what someone paid personally and who agrees to cover refreshments next time.", status: "not_started", sort_order: 4, assignee: null },
];

export default function DelegationPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="mx-auto max-w-4xl">
      <PreviewBanner what="E-Board › Delegation (owner/admin view)" />
      <h1 className="font-display text-3xl tracking-wide text-ivory">DELEGATION</h1>
      <div className="mt-2 h-1 w-16 bg-gold" />
      <p className="mt-4 text-sm text-steel-light">Who owns what, in priority order.</p>
      <div className="mt-8">
        <DelegationBoard initialRows={SAMPLE} canEdit />
      </div>
    </div>
  );
}
