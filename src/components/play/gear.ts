// The chrome gear in public/charms that cuts out cleanly enough to be shown
// at full strength. Sizes are the natural pixels of each file.
export const GEAR = {
  cd: { src: "/charms/cd.webp", w: 300, h: 300 },
  headphones: { src: "/charms/headphones.webp", w: 284, h: 300 },
  "mic-vintage": { src: "/charms/mic-vintage.webp", w: 166, h: 300 },
  "mic-handheld": { src: "/charms/mic-handheld.webp", w: 60, h: 300 },
  guitar: { src: "/charms/guitar-les-paul.webp", w: 110, h: 300 },
  speaker: { src: "/charms/speaker.webp", w: 246, h: 300 },
} as const;

export type GearName = keyof typeof GEAR;
