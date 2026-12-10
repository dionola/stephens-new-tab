import { defaultSettings as s, initialTimer, pause, progress, remaining, reset, selectPhase, skip, start, tick } from "./logic";

const T0 = 1_000_000;
const MIN = 60_000;

describe("pomodoro", () => {
  it("starts, pauses and resumes keeping the remaining time", () => {
    let t = start(initialTimer("d"), s, T0);
    expect(remaining(t, s, T0 + 5 * MIN)).toBe(20 * MIN);
    t = pause(t, T0 + 5 * MIN);
    expect(t.status).toBe("paused");
    expect(remaining(t, s, T0 + 60 * MIN)).toBe(20 * MIN);
    t = start(t, s, T0 + 60 * MIN);
    expect(t.endsAt).toBe(T0 + 80 * MIN);
  });

  it("reports progress from 0 to 1", () => {
    const t = start(initialTimer("d"), s, T0);
    expect(progress(t, s, T0)).toBe(0);
    expect(progress(t, s, T0 + 12.5 * MIN)).toBeCloseTo(0.5);
    expect(progress(t, s, T0 + 99 * MIN)).toBe(1);
  });

  it("finishes work, counts it, and auto-starts a short break", () => {
    const t = start(initialTimer("d"), s, T0);
    expect(tick(t, s, T0 + 10 * MIN, "d").finished).toBeNull();
    const { timer, finished } = tick(t, s, T0 + 25 * MIN, "d");
    expect(finished).toBe("work");
    expect(timer.phase).toBe("short");
    expect(timer.status).toBe("running");
    expect(timer.today.count).toBe(1);
    expect(timer.cycle).toBe(1);
  });

  it("takes a long break every 4th session and resets the cycle after it", () => {
    let t = { ...start(initialTimer("d"), s, T0), cycle: 3 };
    let r = tick(t, s, T0 + 25 * MIN, "d");
    expect(r.timer.phase).toBe("long");
    r = tick(r.timer, s, r.timer.endsAt!, "d");
    expect(r.finished).toBe("long");
    expect(r.timer.cycle).toBe(0);
    expect(r.timer.phase).toBe("work");
    expect(r.timer.status).toBe("idle"); // autoStartWork is off by default
  });

  it("resets the daily count on a new day", () => {
    const t = { ...initialTimer("2026-12-09"), today: { date: "2026-12-09", count: 6 } };
    expect(tick(t, s, T0, "2026-12-10").timer.today).toEqual({ date: "2026-12-10", count: 0 });
  });

  it("skips and selects phases without counting", () => {
    const t = skip(initialTimer("d"), s);
    expect(t.phase).toBe("short");
    expect(t.today.count).toBe(0);
    expect(selectPhase(t, "long").phase).toBe("long");
    expect(reset(start(t, s, T0)).status).toBe("idle");
  });
});
