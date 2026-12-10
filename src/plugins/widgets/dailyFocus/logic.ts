export type FocusEntry = { text: string; date: string; done: boolean; updatedAt: number };

export type Data = {
  focus: FocusEntry | null;
  history: FocusEntry[];
  prompt: string;
  sync: boolean;
  suggestReminder: boolean;
  /** Show the focus as an editorial caption. */
  caption?: boolean;
};

export const defaultData: Data = {
  focus: null,
  history: [],
  prompt: "What is your main focus for today?",
  sync: true,
  suggestReminder: true,
};

/** Today's focus, or null if none was set today. */
export function currentFocus(data: Data, today: string): FocusEntry | null {
  return data.focus && data.focus.date === today ? data.focus : null;
}

/** Set (or clear) today's focus, archiving a previous day's entry. */
export function setFocus(data: Data, text: string | null, today: string, now = Date.now()): Data {
  const history = archive(data, today);
  if (!text || !text.trim()) return { ...data, history, focus: null };
  return { ...data, history, focus: { text: text.trim(), date: today, done: false, updatedAt: now } };
}

export function toggleDone(data: Data, now = Date.now()): Data {
  if (!data.focus) return data;
  return { ...data, focus: { ...data.focus, done: !data.focus.done, updatedAt: now } };
}

/** Move a stale (previous day) focus into history, keeping the last 60 days. */
export function archive(data: Data, today: string): FocusEntry[] {
  if (data.focus && data.focus.date !== today && !data.history.some((h) => h.date === data.focus!.date)) {
    return [data.focus, ...data.history].slice(0, 60);
  }
  return data.history;
}

/**
 * Merge focus set elsewhere (e.g. by Claude via the companion). The newest
 * write wins; remote entries from other days are ignored.
 */
export function mergeRemote(
  data: Data,
  remote: { text: string; done?: boolean; date?: string; updatedAt: number } | null | undefined,
  today: string,
): Data | null {
  if (!remote || (remote.date && remote.date !== today)) return null;
  const local = currentFocus(data, today);
  if (local && local.updatedAt >= remote.updatedAt) return null;
  if (local && local.text === remote.text && local.done === !!remote.done) return null;
  return {
    ...data,
    history: archive(data, today),
    focus: { text: remote.text, done: !!remote.done, date: today, updatedAt: remote.updatedAt },
  };
}

/** Consecutive days (ending today or yesterday) where the focus was completed. */
export function streak(data: Data, today: string): number {
  const done = new Set(
    [data.focus, ...data.history].filter((f): f is FocusEntry => !!f && f.done).map((f) => f.date),
  );
  let count = 0;
  const d = new Date(today + "T12:00:00");
  if (!done.has(today)) d.setDate(d.getDate() - 1);
  for (;;) {
    const key = d.toLocaleDateString("en-CA");
    if (!done.has(key)) break;
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
