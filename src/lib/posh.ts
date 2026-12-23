// The Posh field on an event holds either Posh's embed code or just the
// event's link. Both carry the same slug. Posh's embed is only a ticket picker
// that sends people on to the event's Posh page, so the site links straight
// there with its own button instead of framing it.
export function poshEventUrl(field: string | null): string | null {
  const slug = field?.match(/posh\.vip\/(?:embed\/checkout|e)\/([\w-]+)/i)?.[1];
  return slug ? `https://posh.vip/e/${slug}` : null;
}
