/** Format milliseconds as m:ss (or h:mm:ss). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** YYYY-MM-DD in local time. */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Whole calendar days between two dates (b - a), ignoring time. */
export function dayDiff(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86400000);
}

/** Human label for a due date relative to now: "Overdue · Mon", "Today 5:00 pm", "Tomorrow", "Fri 12 Dec". */
export function formatDue(
  due: string | null | undefined,
  now: Date = new Date(),
  allDay = false,
): { label: string; tone: "overdue" | "today" | "soon" | "later" } | null {
  if (!due) return null;
  const d = new Date(due);
  if (isNaN(d.getTime())) return null;
  const diff = dayDiff(now, d);
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const hasTime = !allDay && !(d.getHours() === 0 && d.getMinutes() === 0);
  if (d.getTime() < now.getTime() && (diff < 0 || hasTime)) {
    const label = diff === 0 ? `Today ${time}` : diff === -1 ? "Yesterday" : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
    return { label, tone: "overdue" };
  }
  if (diff === 0) return { label: hasTime ? `Today ${time}` : "Today", tone: "today" };
  if (diff === 1) return { label: hasTime ? `Tomorrow ${time}` : "Tomorrow", tone: "soon" };
  if (diff < 7) return { label: d.toLocaleDateString(undefined, { weekday: "long" }), tone: "soon" };
  return { label: d.toLocaleDateString(undefined, { day: "numeric", month: "short" }), tone: "later" };
}

/** "just now", "5m ago", "3h ago", "2d ago", or a date. */
export function timeAgo(date: string | number | Date, now: Date = new Date()): string {
  const t = new Date(date).getTime();
  const s = Math.round((now.getTime() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Deterministic pseudo-random index for a given seed string. */
export function seededIndex(seed: string, length: number): number {
  if (length <= 0) return 0;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % length;
}

/** Hostname match: "reddit.com" blocks reddit.com and *.reddit.com. */
export function hostMatches(host: string, pattern: string): boolean {
  const h = host.toLowerCase().replace(/^www\./, "");
  const p = pattern
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
  if (!p) return false;
  return h === p || h.endsWith("." + p);
}
