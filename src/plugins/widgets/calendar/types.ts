export type CalEvent = {
  id: string;
  title: string;
  calendar: string;
  start: string;
  end: string;
  allDay: boolean;
  location?: string | null;
  colour?: string | null;
};

export type Data = {
  showTomorrow: boolean;
  hidden: string[]; // calendar names to hide
  hidePast: boolean;
  max: number;
};

export const defaultData: Data = { showTomorrow: true, hidden: [], hidePast: true, max: 8 };

export type Group = { label: string; date: string; events: CalEvent[] };

/** Group events into Today / Tomorrow, hiding finished and hidden-calendar events. */
export function groupEvents(events: CalEvent[], data: Data, now: Date): Group[] {
  const day = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const ranges = [
    { label: "Today", from: day(0), to: day(1) },
    ...(data.showTomorrow ? [{ label: "Tomorrow", from: day(1), to: day(2) }] : []),
  ];
  return ranges
    .map((r) => ({
      label: r.label,
      date: r.from.toISOString(),
      events: events.filter((e) => {
        if (data.hidden.includes(e.calendar)) return false;
        const s = Date.parse(e.start);
        const en = Date.parse(e.end);
        if (data.hidePast && !e.allDay && en <= now.getTime()) return false;
        return s < r.to.getTime() && en > r.from.getTime();
      }),
    }))
    .filter((g) => g.events.length);
}

/** The next (or current) timed event today. */
export function nextUp(events: CalEvent[], now: Date): { event: CalEvent; inMinutes: number } | null {
  const t = now.getTime();
  const upcoming = events
    .filter((e) => !e.allDay && Date.parse(e.end) > t)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
  if (!upcoming) return null;
  return { event: upcoming, inMinutes: Math.round((Date.parse(upcoming.start) - t) / 60000) };
}
