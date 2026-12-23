import { SHARE_CARDS, type ShareCardName } from "@/lib/shareCards";
import { jpegResponse, renderShareCard } from "@/lib/shareCard";

// Drawn once, at build time.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(SHARE_CARDS).map((card) => ({ card }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ card: string }> }) {
  const { card } = await params;
  if (!(card in SHARE_CARDS)) return new Response("Not found", { status: 404 });
  return jpegResponse(await renderShareCard(SHARE_CARDS[card as ShareCardName]), "public, max-age=86400");
}
