// The shop works on Egypt time. Servers usually run in UTC, so "today",
// day buckets and e-mail timestamps must be computed explicitly in this zone.
export const STORE_TIME_ZONE = "Africa/Cairo";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: STORE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** `YYYY-MM-DD` of an instant, as seen in Egypt. */
export function storeDateKey(date: Date): string {
  return dayFormatter.format(date);
}

/** The `days` most recent Egypt calendar days (oldest first), ending today. */
export function lastStoreDateKeys(days: number, now: Date = new Date()): string[] {
  const [y, m, d] = storeDateKey(now).split("-").map(Number);
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    // Pure calendar arithmetic on the date parts: immune to DST shifts.
    keys.push(new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10));
  }
  return keys;
}

/** Human-readable date + time in Egypt time (for e-mails). */
export function formatStoreDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: STORE_TIME_ZONE,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

/** Short relative time string (e.g. "5m ago", "2h ago", "3d ago"). */
export function formatRelativeTime(date: Date | string, now: Date = new Date()): string {
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

/** True when an order has been waiting without confirmation past the threshold (default 30 mins). */
export function isWaitingConfirmationTooLong(
  createdAt: Date | string,
  thresholdMinutes = 30,
  now: Date = new Date()
): boolean {
  const diffMs = now.getTime() - new Date(createdAt).getTime();
  return diffMs > thresholdMinutes * 60 * 1000;
}
