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
  /** "list" (default) or a single editorial caption for the next event. */
  style?: "list" | "caption";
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

/**
 * The event a caption should show and its kicker: the current or next timed
 * event today ("Now · until 7:00 pm", "In 25 min", "Later · 6:00 pm"), else
 * tomorrow's first event, else null.
 */
export function captionEvent(
  events: CalEvent[],
  now: Date,
  time: (iso: string) => string,
): { event: CalEvent; kicker: string } | null {
  const t = now.getTime();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const endOfTomorrow = endOfToday + 86_400_000;
  const timed = events.filter((e) => !e.allDay && Date.parse(e.end) > t).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const next = timed[0];
  if (next && Date.parse(next.start) < endOfToday) {
    const mins = Math.round((Date.parse(next.start) - t) / 60000);
    if (mins <= 0) return { event: next, kicker: `Now · until ${time(next.end)}` };
    if (mins < 60) return { event: next, kicker: `In ${mins} min` };
    if (mins < 180) return { event: next, kicker: `In ${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min` : ""}`.trim() };
    return { event: next, kicker: `Later · ${time(next.start)}` };
  }
  const allDay = events.find((e) => e.allDay && Date.parse(e.start) <= t && Date.parse(e.end) > t);
  if (allDay) return { event: allDay, kicker: "Today" };
  if (next && Date.parse(next.start) < endOfTomorrow) return { event: next, kicker: `Tomorrow · ${time(next.start)}` };
  return null;
}
