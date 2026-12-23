import { toString as qrToSvg } from "qrcode";
import AddPanel from "@/components/hub/AddPanel";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { formatEventDay, upcomingCutoffIso } from "@/lib/eventTimezone";
import { shortEventName } from "@/lib/flyers";
import { QR_PAGES, qrUrl } from "@/lib/qrLinks";
import { createClient } from "@/lib/supabase/server";
import { canManage, getEffectiveRole } from "@/lib/supabase/role";
import { deleteQrLink } from "./actions";
import { NewQrForm, QrDestination, type QrOption } from "./QrForms";

type QrLink = { id: string; code: string; label: string; destination: string; created_at: string };
type Stats = { link_id: string; scans: number; joins: number; rsvps: number; partners: number; last_scan: string | null };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" });

export default async function QrCodesPage() {
  if (!canManage(await getEffectiveRole())) {
    return (
      <div>
        <h1 className="hub-title">Flyer QR codes</h1>
        <p className="mt-6 text-steel-light">QR codes are restricted to owner/admin accounts.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const [{ data: links, error }, { data: stats, error: statsError }, { data: upcoming }] = await Promise.all([
    supabase.from("qr_links").select("*").order("created_at", { ascending: false }),
    supabase.rpc("qr_link_stats"),
    supabase.from("events").select("id, name, date").gte("date", upcomingCutoffIso()).order("date"),
  ]);
  if (error || statsError) console.error("Failed to load QR codes:", (error ?? statsError)!.message);

  const list = (links ?? []) as QrLink[];
  const byLink = new Map(((stats ?? []) as Stats[]).map((s) => [s.link_id, s]));
  const events: QrOption[] = (upcoming ?? []).map((e) => ({ path: `/events/${e.id}`, label: `${shortEventName(e.name)}, ${formatEventDay(e.date)}` }));

  // Codes pointing at an event that's over still need it in their menu.
  const known = new Set<string>([...QR_PAGES.map((p) => p.path), ...events.map((e) => e.path)]);
  const oldIds = [...new Set(list.map((l) => l.destination).filter((d) => !known.has(d) && d.startsWith("/events/")))].map((d) => d.slice("/events/".length));
  const { data: old } = oldIds.length ? await supabase.from("events").select("id, name").in("id", oldIds) : { data: [] };
  const oldNames = new Map((old ?? []).map((e) => [`/events/${e.id}`, `${shortEventName(e.name)} (over)`]));

  // Dark on white with a quiet edge: what cameras read fastest.
  const svgs = await Promise.all(list.map((l) => qrToSvg(qrUrl(l.code), { type: "svg", errorCorrectionLevel: "M", margin: 2, color: { dark: "#070919", light: "#ffffff" } })));

  return (
    <div>
      <h1 className="hub-title">Flyer QR codes</h1>
      <p className="lede mt-4 text-steel-light">
        Make one for each flyer or table, so you can see which ones bring people in. You can change where a code goes after it&apos;s printed.
      </p>

      {error ? (
        <p className="mt-8 border-l-4 border-red-400 pl-4">
          QR codes need a quick database update first. Run 0056_reminders_qr_partners.sql in Supabase, then refresh.
        </p>
      ) : (
        <>
          <AddPanel label="New QR code">
            <NewQrForm options={{ pages: QR_PAGES, events }} />
          </AddPanel>

          {list.length === 0 ? (
            <p className="mt-8 text-steel-light">No codes yet. Start with one for tabling that opens the join form.</p>
          ) : (
            <ul className="rows mt-8">
              {list.map((l, i) => {
                const s = byLink.get(l.id);
                const results = [
                  [s?.scans ?? 0, "scans"],
                  [s?.joins ?? 0, "joined"],
                  [s?.rsvps ?? 0, "RSVPs"],
                  ...(s?.partners ? [[s.partners, "partners"] as const] : []),
                ] as const;
                const extra = known.has(l.destination) ? [] : [{ path: l.destination, label: oldNames.get(l.destination) ?? "An event that's gone" }];
                return (
                  <li key={l.id} className="row grid gap-x-10 gap-y-6 !py-8 sm:grid-cols-[11rem_1fr]">
                    <div className="w-44 self-start bg-white [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label={`QR code for ${l.label}`} dangerouslySetInnerHTML={{ __html: svgs[i] }} />
                    <div className="min-w-0">
                      <h2 className="text-xl font-medium [overflow-wrap:anywhere]">{l.label}</h2>
                      <p className="text-steel-light">
                        Made {day(l.created_at)}
                        {s?.last_scan ? `, last scanned ${day(s.last_scan)}` : ", not scanned yet"}
                      </p>
                      <dl className="mt-4 flex flex-wrap gap-x-9 gap-y-3">
                        {results.map(([n, what]) => (
                          <div key={what} className="flex flex-col-reverse">
                            <dt className="text-steel-light">{what}</dt>
                            <dd className="font-display text-5xl leading-none">{n}</dd>
                          </div>
                        ))}
                      </dl>
                      <div className="mt-5 max-w-md">
                        <QrDestination id={l.id} value={l.destination} options={{ pages: QR_PAGES, events: [...events, ...extra] }} />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
                        <a href={`/eboard/qr-codes/${l.id}/png`} download className="act">
                          Download PNG
                        </a>
                        <a href={`/eboard/qr-codes/${l.id}/svg`} download className="act">
                          Download SVG
                        </a>
                        <form action={deleteQrLink}>
                          <input type="hidden" name="id" value={l.id} />
                          <ConfirmSubmitButton message={`Delete "${l.label}"? Its counts go too, and printed copies will just open the homepage.`} className="act act-danger">
                            Delete
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-8 max-w-2xl text-steel-light">
            Joined and RSVPs count anyone who fills out the form within two weeks of scanning, on the same phone. PNG is for Canva and Instagram, SVG stays sharp at any print size.
          </p>
        </>
      )}
    </div>
  );
}
