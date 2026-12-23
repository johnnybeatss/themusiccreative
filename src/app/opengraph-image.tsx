import { SHARE_CARDS } from "@/lib/shareCards";
import { CARD_H, CARD_W, jpegResponse, renderShareCard } from "@/lib/shareCard";

// The homepage's link preview, and the fallback for any page that doesn't set
// its own. Every other card is drawn by src/app/og.
export const alt = "The Music Creative @ FIU";
export const size = { width: CARD_W, height: CARD_H };
export const contentType = "image/jpeg";

export default async function Image() {
  return jpegResponse(await renderShareCard(SHARE_CARDS.home), "public, max-age=86400");
}
