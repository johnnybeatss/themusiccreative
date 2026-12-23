// Shared by the public form and the hub inbox. The database only takes these
// values (0056_reminders_qr_partners.sql).
export const PARTNER_KINDS = [
  { value: "studio", label: "A studio" },
  { value: "brand", label: "A brand" },
  { value: "venue", label: "A venue or campus group" },
  { value: "artist", label: "An artist or speaker" },
  { value: "other", label: "Something else" },
] as const;
