import { dayDiff, formatClock, formatDue, hostMatches, localDateKey, seededIndex, timeAgo } from "./format";

describe("formatClock", () => {
  it("formats minutes and seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(25 * 60_000)).toBe("25:00");
    expect(formatClock(61_499)).toBe("1:01");
  });
  it("adds hours when needed and never goes negative", () => {
    expect(formatClock(3_725_000)).toBe("1:02:05");
    expect(formatClock(-5000)).toBe("0:00");
  });
});

describe("dates", () => {
  it("localDateKey pads month and day", () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
  it("dayDiff ignores time of day", () => {
    expect(dayDiff(new Date(2026, 11, 10, 23, 0), new Date(2026, 11, 11, 1, 0))).toBe(1);
    expect(dayDiff(new Date(2026, 11, 10, 1), new Date(2026, 11, 10, 23))).toBe(0);
    expect(dayDiff(new Date(2026, 11, 10), new Date(2026, 11, 3))).toBe(-7);
  });
});

describe("formatDue", () => {
  const now = new Date(2026, 11, 10, 14, 0);
  it("returns null for missing or invalid dates", () => {
    expect(formatDue(null, now)).toBeNull();
    expect(formatDue("nonsense", now)).toBeNull();
  });
  it("flags overdue items", () => {
    expect(formatDue(new Date(2026, 11, 8).toISOString(), now)?.tone).toBe("overdue");
    expect(formatDue(new Date(2026, 11, 9).toISOString(), now)?.label).toBe("Yesterday");
    expect(formatDue(new Date(2026, 11, 10, 9, 30).toISOString(), now)?.tone).toBe("overdue");
  });
  it("treats an all-day item due today as today, not overdue", () => {
    expect(formatDue(new Date(2026, 11, 10).toISOString(), now, true)).toEqual({ label: "Today", tone: "today" });
  });
  it("labels tomorrow, this week and later", () => {
    expect(formatDue(new Date(2026, 11, 11).toISOString(), now)).toEqual({ label: "Tomorrow", tone: "soon" });
    expect(formatDue(new Date(2026, 11, 14).toISOString(), now)?.tone).toBe("soon");
    expect(formatDue(new Date(2027, 1, 1).toISOString(), now)?.tone).toBe("later");
  });
});

describe("timeAgo", () => {
  const now = new Date(2026, 11, 10, 12, 0);
  it("buckets durations", () => {
    expect(timeAgo(now.getTime() - 10_000, now)).toBe("just now");
    expect(timeAgo(now.getTime() - 5 * 60_000, now)).toBe("5m ago");
    expect(timeAgo(now.getTime() - 3 * 3_600_000, now)).toBe("3h ago");
    expect(timeAgo(now.getTime() - 2 * 86_400_000, now)).toBe("2d ago");
  });
});

describe("seededIndex", () => {
  it("is deterministic and in range", () => {
    expect(seededIndex("2026-12-10", 15)).toBe(seededIndex("2026-12-10", 15));
    for (const s of ["a", "b", "2026-01-01", ""]) {
      const i = seededIndex(s, 7);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(7);
    }
    expect(seededIndex("x", 0)).toBe(0);
  });
});

describe("hostMatches", () => {
  it("matches the domain and its subdomains", () => {
    expect(hostMatches("reddit.com", "reddit.com")).toBe(true);
    expect(hostMatches("old.reddit.com", "reddit.com")).toBe(true);
    expect(hostMatches("www.youtube.com", "youtube.com")).toBe(true);
  });
  it("tolerates pasted URLs in the blocklist", () => {
    expect(hostMatches("x.com", "https://www.x.com/home")).toBe(true);
  });
  it("does not match lookalike domains or blanks", () => {
    expect(hostMatches("notreddit.com", "reddit.com")).toBe(false);
    expect(hostMatches("reddit.com.evil.io", "reddit.com")).toBe(false);
    expect(hostMatches("reddit.com", "  ")).toBe(false);
  });
});
