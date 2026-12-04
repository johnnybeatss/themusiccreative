// Mirrors public.semester_for() in 0051_delegation_v2.sql.
// Spring = Jan-May, Summer = Jun-Jul, Fall = Aug-Dec.
export function semesterFor(d: Date): string {
  const m = d.getMonth() + 1;
  return `${d.getFullYear()}-${m <= 5 ? "spring" : m <= 7 ? "summer" : "fall"}`;
}

export function semesterLabel(key: string): string {
  const [y, s] = key.split("-");
  return `${s.charAt(0).toUpperCase()}${s.slice(1)} ${y}`;
}

export const DEFAULT_REQUIRED = 2;
