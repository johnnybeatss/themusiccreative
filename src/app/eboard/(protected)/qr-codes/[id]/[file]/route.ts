import { toBuffer, toString as qrToSvg } from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { canManage, getMyRole } from "@/lib/supabase/role";
import { qrUrl } from "@/lib/qrLinks";

// The printable file. "Q" keeps it readable with a quarter of it scuffed or
// covered, which matters more on a flyer than on a screen.
const LOOK = { errorCorrectionLevel: "Q", margin: 3, color: { dark: "#070919", light: "#ffffff" } } as const;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  if (!canManage(await getMyRole())) return new Response("Forbidden", { status: 403 });
  const { id, file } = await params;
  if (file !== "png" && file !== "svg") return new Response("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: link } = await supabase.from("qr_links").select("code, label").eq("id", id).maybeSingle();
  if (!link) return new Response("Not found", { status: 404 });

  const url = qrUrl(link.code);
  const body = file === "png" ? new Uint8Array(await toBuffer(url, { ...LOOK, type: "png", width: 2048 })) : await qrToSvg(url, { ...LOOK, type: "svg" });
  const slug = link.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || link.code;
  return new Response(body, {
    headers: {
      "Content-Type": file === "png" ? "image/png" : "image/svg+xml",
      "Content-Disposition": `attachment; filename="tmc-qr-${slug}.${file}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
