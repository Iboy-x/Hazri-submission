// Date/time helpers. Events default to Pakistan Standard Time (Asia/Karachi).
// We store everything as ISO strings (UTC) and format for display using the
// event timezone via Intl, so there is no dependency on a tz database beyond
// what the browser/runtime already ships.

export const DEFAULT_TIMEZONE = "Asia/Karachi";

export function formatDate(
  iso: string | null | undefined,
  tz: string = DEFAULT_TIMEZONE
): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatTime(
  iso: string | null | undefined,
  tz: string = DEFAULT_TIMEZONE
): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatDateTime(
  iso: string | null | undefined,
  tz: string = DEFAULT_TIMEZONE
): string {
  if (!iso) return "—";
  return `${formatDate(iso, tz)} · ${formatTime(iso, tz)}`;
}

export function formatDateTimeShort(
  iso: string | null | undefined,
  tz: string = DEFAULT_TIMEZONE
): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

/** Human relative time, e.g. "3 minutes ago", "in 2 days". */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso).getTime();
  if (isNaN(d)) return "—";
  const diff = d - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const mins = Math.round(abs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return rtf.format(Math.round(diff / 60000), "minute");
  const hours = Math.round(abs / 3600000);
  if (hours < 24) return rtf.format(Math.round(diff / 3600000), "hour");
  const days = Math.round(abs / 86400000);
  if (days < 30) return rtf.format(Math.round(diff / 86400000), "day");
  const months = Math.round(abs / (30 * 86400000));
  if (months < 12) return rtf.format(Math.round(diff / (30 * 86400000)), "month");
  return rtf.format(Math.round(diff / (365 * 86400000)), "year");
}

/** Combine a yyyy-mm-dd date and HH:mm time (interpreted in Asia/Karachi) into
 * a UTC ISO string. PKT has a fixed +05:00 offset (no DST), so we can build the
 * ISO directly with that offset. */
export function pktDateTimeToISO(date: string, time: string): string {
  if (!date) return "";
  const t = time || "00:00";
  // e.g. 2026-03-14T09:00:00+05:00 -> normalised to UTC ISO
  const d = new Date(`${date}T${t}:00+05:00`);
  return isNaN(d.getTime()) ? "" : d.toISOString();
}

/** Inverse of pktDateTimeToISO: split an ISO string into PKT date + time parts
 * suitable for <input type="date"> / <input type="time">. */
export function isoToPktParts(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { date: "", time: "" };
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  let hour = get("hour");
  if (hour === "24") hour = "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${hour}:${get("minute")}`,
  };
}

export function isPast(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const d = new Date(iso).getTime();
  return !isNaN(d) && d < Date.now();
}

/** Day key (yyyy-mm-dd in PKT) used to bucket time-series analytics. */
export function pktDayKey(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function dayLabel(dayKey: string): string {
  const d = new Date(`${dayKey}T00:00:00+05:00`);
  if (isNaN(d.getTime())) return dayKey;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DEFAULT_TIMEZONE,
    day: "numeric",
    month: "short",
  }).format(d);
}
