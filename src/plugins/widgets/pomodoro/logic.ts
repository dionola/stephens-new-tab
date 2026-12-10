export type Phase = "work" | "short" | "long";
export type Status = "idle" | "running" | "paused";

export type Settings = {
  work: number; // minutes
  short: number;
  long: number;
  longEvery: number;
  autoStartBreaks: boolean;
  autoStartWork: boolean;
  blockDuringWork: boolean;
  sound: boolean;
  notify: boolean;
  showInTitle: boolean;
};

export type Timer = {
  phase: Phase;
  status: Status;
  endsAt: number | null;
  remaining: number | null; // ms, when paused
  cycle: number; // work sessions completed in this cycle
  today: { date: string; count: number };
};

export const defaultSettings: Settings = {
  work: 25,
  short: 5,
  long: 15,
  longEvery: 4,
  autoStartBreaks: true,
  autoStartWork: false,
  blockDuringWork: false,
  sound: true,
  notify: true,
  showInTitle: true,
};

export const initialTimer = (date: string): Timer => ({
  phase: "work",
  status: "idle",
  endsAt: null,
  remaining: null,
  cycle: 0,
  today: { date, count: 0 },
});

export const PHASE_LABEL: Record<Phase, string> = {
  work: "Focus",
  short: "Short break",
  long: "Long break",
};

export const duration = (phase: Phase, s: Settings) => s[phase] * 60_000;

/** Milliseconds left in the current phase. */
export function remaining(t: Timer, s: Settings, now: number): number {
  if (t.status === "running" && t.endsAt) return Math.max(0, t.endsAt - now);
  if (t.status === "paused" && t.remaining != null) return t.remaining;
  return duration(t.phase, s);
}

export function start(t: Timer, s: Settings, now: number): Timer {
  if (t.status === "running") return t;
  const left = t.status === "paused" && t.remaining != null ? t.remaining : duration(t.phase, s);
  return { ...t, status: "running", endsAt: now + left, remaining: null };
}

export function pause(t: Timer, now: number): Timer {
  if (t.status !== "running" || !t.endsAt) return t;
  return { ...t, status: "paused", remaining: Math.max(0, t.endsAt - now), endsAt: null };
}

export function reset(t: Timer): Timer {
  return { ...t, status: "idle", endsAt: null, remaining: null };
}

export function selectPhase(t: Timer, phase: Phase): Timer {
  return { ...t, phase, status: "idle", endsAt: null, remaining: null };
}

function nextPhase(t: Timer, s: Settings, cycle: number): Phase {
  if (t.phase !== "work") return "work";
  return cycle > 0 && cycle % s.longEvery === 0 ? "long" : "short";
}

/** Skip to the next phase without counting the current one. */
export function skip(t: Timer, s: Settings): Timer {
  return { ...t, phase: nextPhase(t, s, t.phase === "work" ? t.cycle + 1 : t.cycle), status: "idle", endsAt: null, remaining: null };
}

/**
 * Advance the timer. If the current phase has finished, move to the next one
 * and report which phase finished.
 */
export function tick(t: Timer, s: Settings, now: number, today: string): { timer: Timer; finished: Phase | null } {
  let timer = t.today.date === today ? t : { ...t, today: { date: today, count: 0 } };
  if (timer.status !== "running" || !timer.endsAt || now < timer.endsAt) {
    return { timer, finished: null };
  }
  const finished = timer.phase;
  let cycle = timer.cycle;
  let count = timer.today.count;
  if (finished === "work") {
    cycle += 1;
    count += 1;
  } else if (finished === "long") {
    cycle = 0;
  }
  const phase = nextPhase(timer, s, cycle);
  const auto = phase === "work" ? s.autoStartWork : s.autoStartBreaks;
  timer = {
    ...timer,
    phase,
    cycle,
    today: { ...timer.today, count },
    status: auto ? "running" : "idle",
    endsAt: auto ? now + duration(phase, s) : null,
    remaining: null,
  };
  return { timer, finished };
}

/** Fraction (0..1) of the current phase that has elapsed. */
export function progress(t: Timer, s: Settings, now: number): number {
  const total = duration(t.phase, s);
  return total ? 1 - remaining(t, s, now) / total : 0;
}
