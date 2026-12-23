import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp, { type OverlayOptions } from "sharp";

// The picture that shows up when someone texts or posts a link: club footage
// graded the same blue as the site, the page's name in the headline face, and
// the flyer in full color when the link is an event.
//
// sharp does the photo work because Satori (what ImageResponse draws with)
// can't blend images or read webp. It isn't in package.json because it comes
// with Next (its own image optimizer runs on it). Satori only sets the type. The result goes
// out as a JPEG around 100KB: WhatsApp skips previews that are too heavy.

export const CARD_W = 1200;
export const CARD_H = 630;

// "50% 40%"-style focus, same idea as object-position.
type Card = {
  photo: string;
  focusY?: number;
  title?: string;
  line?: string;
  flyer?: Buffer | null;
};

const inPublic = (p: string) => readFile(join(process.cwd(), "public", p));

// Same faces as src/app/layout.tsx. Google sends TrueType, which is what
// Satori needs, to anything that isn't a browser. Next keeps the response, so
// this runs once per deploy. If it ever fails the card still renders.
async function googleFont(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`, {
        cache: "force-cache",
        signal: AbortSignal.timeout(5000),
      })
    ).text();
    const url = css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url, { cache: "force-cache", signal: AbortSignal.timeout(5000) });
    return res.ok ? await res.arrayBuffer() : null;
  } catch (err) {
    console.error(`share card: couldn't load ${family}:`, err);
    return null;
  }
}

async function gradedPhoto(photo: string, focusY: number, darkSide: boolean) {
  const src = sharp(await inPublic(photo));
  const { width = CARD_W, height = CARD_H } = await src.metadata();
  const scale = Math.max(CARD_W / width, CARD_H / height);
  const w = Math.ceil(width * scale);
  const h = Math.ceil(height * scale);
  const gray = await src
    .resize(w, h)
    .extract({ left: Math.floor((w - CARD_W) / 2), top: Math.floor((h - CARD_H) * focusY), width: CARD_W, height: CARD_H })
    .greyscale()
    .normalise()
    .linear(1.5, -16)
    .toColourspace("srgb")
    .png()
    .toBuffer();
  const layer = (svg: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}">${svg}</svg>`);
  return sharp(gray)
    .composite([
      { input: layer(`<rect width="100%" height="100%" fill="#5868ff"/>`), blend: "multiply" },
      { input: layer(`<rect width="100%" height="100%" fill="#080c3a"/>`), blend: "screen" },
      {
        input: layer(
          `<defs>
            <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070919" stop-opacity=".25"/><stop offset=".35" stop-color="#070919" stop-opacity="0"/><stop offset="1" stop-color="#070919" stop-opacity=".95"/></linearGradient>
            <linearGradient id="l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#070919" stop-opacity="${darkSide ? 0.7 : 0.35}"/><stop offset=".75" stop-color="#070919" stop-opacity="0"/></linearGradient>
          </defs><rect width="100%" height="100%" fill="url(#l)"/><rect width="100%" height="100%" fill="url(#b)"/>`
        ),
      },
    ])
    .png()
    .toBuffer();
}

function titleSize(title: string, narrow: boolean) {
  const n = title.length;
  const steps: [number, number][] = narrow ? [[14, 150], [26, 116], [44, 92], [70, 74]] : [[8, 230], [13, 184], [24, 164], [44, 124], [70, 96]];
  return (steps.find(([max]) => n <= max) ?? [0, 62])[1];
}

export async function renderShareCard({ photo, focusY = 0.4, title, line, flyer }: Card): Promise<Buffer> {
  const [bg, head, text, logoFile] = await Promise.all([
    gradedPhoto(photo, focusY, !!flyer),
    googleFont("BBH Bogle", 400),
    googleFont("Familjen Grotesk", 500),
    inPublic("logo-white.webp"),
  ]);
  const layers: OverlayOptions[] = [];

  let textWidth = CARD_W - 128;
  if (flyer) {
    try {
      const art = await sharp(flyer)
        .resize({ height: 540, width: 480, fit: "inside" })
        .png()
        .toBuffer();
      const turned = await sharp(art).rotate(2.5, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      const { width = 0, height = 0 } = await sharp(turned).metadata();
      const left = CARD_W - width - 44;
      layers.push({ input: turned, left, top: Math.round((CARD_H - height) / 2) });
      textWidth = left - 64 - 36;
    } catch (err) {
      // An upload sharp can't read: the card goes out without the flyer.
      console.error("share card: couldn't read the flyer:", err);
    }
  }
  const narrow = textWidth < CARD_W - 128;

  const logo = await sharp(logoFile).resize({ width: title ? 210 : 760 }).png().toBuffer();
  if (title) layers.push({ input: logo, left: 54, top: 44 });
  else layers.push({ input: logo, left: 48, top: 176 });

  const fonts = [
    head && { name: "head", data: head, weight: 400 as const },
    text && { name: "text", data: text, weight: 500 as const },
  ].filter((f) => !!f);
  const type = await new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "0 64px 52px", color: "#eef0ff" }}>
        {title && (
          <div style={{ display: "flex", width: textWidth, fontFamily: "head", fontSize: titleSize(title, narrow), lineHeight: 0.92, textTransform: "uppercase" }}>
            {title}
          </div>
        )}
        {line && (
          <div style={{ display: "flex", width: textWidth, marginTop: 22, fontFamily: "text", fontSize: title ? 34 : 42, lineHeight: 1.25, color: "#dfe3ff" }}>
            {line}
          </div>
        )}
      </div>
    ),
    { width: CARD_W, height: CARD_H, ...(fonts.length ? { fonts } : {}) }
  ).arrayBuffer();
  layers.push({ input: Buffer.from(type), left: 0, top: 0 });

  return sharp(bg).composite(layers).flatten({ background: "#070919" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

export function jpegResponse(body: Buffer, cacheControl: string) {
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/jpeg", "Cache-Control": cacheControl } });
}
