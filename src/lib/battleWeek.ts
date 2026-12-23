const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Days since Monday 12 AM in Miami, so Friday noon is 4.5.
export function weekPosition(now: Date): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value])
  );
  const day = DAYS.indexOf(p.weekday);
  return day + (Number(p.hour) + Number(p.minute) / 60) / 24;
}

export const weekPositionNow = () => weekPosition(new Date());
