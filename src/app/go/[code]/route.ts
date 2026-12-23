import { after, NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import { QR_CODE_RE, QR_COOKIE, QR_COOKIE_DAYS } from "@/lib/qrLinks";

// Link previews and crawlers aren't people pointing a camera at a flyer.
const ROBOT = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|discord|telegram|curl|wget|python|headless/i;

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  const to = (path: string) => {
    // Just the path, so people stay on whichever address they came in on.
    return new NextResponse(null, { status: 307, headers: { Location: path, "Cache-Control": "no-store" } });
  };
  // A code that's been deleted or mistyped still lands somewhere useful.
  if (!QR_CODE_RE.test(code)) return to("/");

  let link: { id: string; destination: string } | null = null;
  const db = createServiceClient();
  try {
    const { data, error } = await db.from("qr_links").select("id, destination").eq("code", code).maybeSingle();
    if (error) console.error("QR lookup failed:", error.message);
    link = data;
  } catch (err) {
    console.error("QR lookup failed:", err);
  }
  if (!link || !/^\/(?!\/)/.test(link.destination)) return to("/");

  const res = to(link.destination);
  if (request.method === "GET" && !ROBOT.test(request.headers.get("user-agent") ?? "")) {
    const id = link.id;
    after(async () => {
      const { error } = await db.from("qr_hits").insert({ link_id: id, kind: "scan" });
      if (error) console.error("QR scan not counted:", error.message);
    });
    res.cookies.set(QR_COOKIE, code, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: QR_COOKIE_DAYS * 24 * 60 * 60,
      path: "/",
    });
  }
  return res;
}
