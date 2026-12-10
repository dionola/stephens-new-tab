import { CalEvent, captionEvent } from "./types";

const now = new Date(2026, 11, 10, 14, 0);
const at = (h: number, m = 0, day = 0) => new Date(2026, 11, 10 + day, h, m).toISOString();
const ev = (id: string, s: string, e: string, extra: Partial<CalEvent> = {}): CalEvent => ({ id, title: id, calendar: "Home", start: s, end: e, allDay: false, ...extra });
const hm = (iso: string) => {
  const d = new Date(iso);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
};

describe("calendar caption", () => {
  it("shows an event in progress", () => {
    expect(captionEvent([ev("call", at(13, 30), at(15))], now, hm)).toMatchObject({ kicker: "Now · until 15:00" });
  });

  it("counts down to something soon", () => {
    expect(captionEvent([ev("tea", at(14, 25), at(15))], now, hm)?.kicker).toBe("In 25 min");
    expect(captionEvent([ev("gym", at(15, 30), at(16))], now, hm)?.kicker).toBe("In 1 h 30 min");
    expect(captionEvent([ev("film", at(19), at(21))], now, hm)?.kicker).toBe("Later · 19:00");
  });

  it("falls back to an all-day event, then tomorrow", () => {
    const allDay = ev("Birthday", at(0), at(0, 0, 1), { allDay: true });
    const tomorrow = ev("dentist", at(10, 0, 1), at(11, 0, 1));
    expect(captionEvent([allDay, tomorrow], now, hm)).toMatchObject({ kicker: "Today", event: { id: "Birthday" } });
    expect(captionEvent([tomorrow], now, hm)?.kicker).toBe("Tomorrow · 10:00");
    expect(captionEvent([ev("old", at(9), at(10))], now, hm)).toBeNull();
  });
});
