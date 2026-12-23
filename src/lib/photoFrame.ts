import type { CSSProperties } from "react";

// E-Board photos show from the top, which suits most portraits. The ones here
// need their own framing. Keyed by file, so uploading a new photo drops it.
const FRAMES: Record<string, { portrait: CSSProperties; square: CSSProperties }> = {
  // Christian: standing low in the corner of a tall street shot.
  "77138c46-f12d-45af-9b39-b91d5bf6d731": {
    portrait: { objectPosition: "50% 100%", transform: "scale(1.8)", transformOrigin: "100% 95%" },
    square: { objectPosition: "50% 100%", transform: "scale(2.4)", transformOrigin: "100% 55%" },
  },
};

function find(url: string) {
  const file = url.split("/").pop()?.split(".")[0];
  return file ? FRAMES[file] : undefined;
}

export const photoFrame = (url: string) => find(url)?.portrait;
export const photoThumb = (url: string) => find(url)?.square;
