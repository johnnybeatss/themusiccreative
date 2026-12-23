import type { CSSProperties } from "react";

// E-Board photos show from the top, which suits most portraits. The ones here
// need their own framing. Keyed by file, so uploading a new photo drops it.
const FRAMES: Record<string, CSSProperties> = {
  // Christian: standing low in the corner of a tall street shot.
  "77138c46-f12d-45af-9b39-b91d5bf6d731": {
    objectPosition: "50% 100%",
    transform: "scale(1.8)",
    transformOrigin: "100% 95%",
  },
};

export function photoFrame(url: string): CSSProperties | undefined {
  const file = url.split("/").pop()?.split(".")[0];
  return file ? FRAMES[file] : undefined;
}
