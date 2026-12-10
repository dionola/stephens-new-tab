import { useCallback, useEffect, useState } from "react";
import { companion } from "./companion";

/**
 * Focus Mode state is shared between the Focus Mode widget, the Pomodoro
 * widget, the extension's background site blocker and (via the companion)
 * Claude. It lives in extension local storage (or localStorage on web).
 */
export type FocusModeState = {
  active: boolean;
  startedAt: number | null;
  endsAt: number | null;
  /** What started it */
  source: "focus" | "pomodoro" | "claude" | null;
  /** Whether to show the "are you sure?" prompt on blocked sites */
  blockSites: boolean;
  blocklist: string[];
  /** host -> timestamp until which the user chose to continue anyway */
  allow: Record<string, number>;
  updatedAt: number;
};

export const FOCUS_MODE_KEY = "tablissPlus.focusMode";
const EVENT = "tablissplus:focusmode";

export const DEFAULT_BLOCKLIST = [
  "youtube.com",
  "reddit.com",
  "x.com",
  "twitter.com",
  "instagram.com",
  "facebook.com",
  "tiktok.com",
  "netflix.com",
];

export const defaultFocusMode: FocusModeState = {
  active: false,
  startedAt: null,
  endsAt: null,
  source: null,
  blockSites: true,
  blocklist: DEFAULT_BLOCKLIST,
  allow: {},
  updatedAt: 0,
};

const isExtension = () => BUILD_TARGET !== "web" && typeof browser !== "undefined";

/** Effective state: an expired session counts as inactive. */
export function effectiveFocusMode(s: FocusModeState, now = Date.now()): FocusModeState {
  if (s.active && s.endsAt && s.endsAt <= now) return { ...s, active: false };
  return s;
}

export async function readFocusMode(): Promise<FocusModeState> {
  let raw: unknown;
  if (isExtension()) {
    raw = (await browser.storage.local.get(FOCUS_MODE_KEY))[FOCUS_MODE_KEY];
  } else {
    try {
      raw = JSON.parse(localStorage.getItem(FOCUS_MODE_KEY) || "null");
    } catch {}
  }
  return { ...defaultFocusMode, ...((raw as Partial<FocusModeState>) || {}) };
}

export async function writeFocusMode(
  patch: Partial<FocusModeState>,
  { sync = true } = {},
): Promise<FocusModeState> {
  const next = { ...(await readFocusMode()), ...patch, updatedAt: Date.now() };
  if (isExtension()) {
    await browser.storage.local.set({ [FOCUS_MODE_KEY]: next });
  } else {
    localStorage.setItem(FOCUS_MODE_KEY, JSON.stringify(next));
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  if (sync && ("active" in patch || "endsAt" in patch)) {
    companion("/state", {
      method: "PATCH",
      body: { focusMode: { active: next.active, endsAt: next.endsAt, source: next.source } },
    }).catch(() => {});
  }
  return next;
}

export function startFocus(
  minutes: number | null,
  source: FocusModeState["source"] = "focus",
) {
  const now = Date.now();
  return writeFocusMode({
    active: true,
    startedAt: now,
    endsAt: minutes ? now + minutes * 60_000 : null,
    source,
    allow: {},
  });
}

export const stopFocus = () =>
  writeFocusMode({ active: false, endsAt: null, startedAt: null, source: null, allow: {} });

/** React hook for focus mode state, kept in sync across tabs and Claude. */
export function useFocusMode(): [
  FocusModeState,
  (patch: Partial<FocusModeState>) => Promise<FocusModeState>,
] {
  const [state, setState] = useState<FocusModeState>(defaultFocusMode);

  useEffect(() => {
    let alive = true;
    readFocusMode().then((s) => alive && setState(s));

    const onLocal = (e: Event) => setState((e as CustomEvent).detail);
    window.addEventListener(EVENT, onLocal);

    let cleanup = () => {};
    if (isExtension()) {
      const onChange = (changes: Record<string, { newValue?: unknown }>, area: string) => {
        if (area === "local" && changes[FOCUS_MODE_KEY]?.newValue) {
          setState({ ...defaultFocusMode, ...(changes[FOCUS_MODE_KEY].newValue as FocusModeState) });
        }
      };
      browser.storage.onChanged.addListener(onChange);
      cleanup = () => browser.storage.onChanged.removeListener(onChange);
    } else {
      const onStorage = (e: StorageEvent) => {
        if (e.key === FOCUS_MODE_KEY && e.newValue) setState({ ...defaultFocusMode, ...JSON.parse(e.newValue) });
      };
      window.addEventListener("storage", onStorage);
      cleanup = () => window.removeEventListener("storage", onStorage);
    }

    // Adopt changes made by Claude through the companion (MCP set_focus_mode).
    const pull = async () => {
      try {
        const remote = await companion<{ focusMode?: { active: boolean; endsAt: number | null; updatedAt: number } | null }>("/state");
        const local = await readFocusMode();
        const fm = remote.focusMode;
        if (fm && fm.updatedAt > local.updatedAt + 1000) {
          await writeFocusMode(
            { active: fm.active, endsAt: fm.endsAt, startedAt: fm.active ? fm.updatedAt : null, source: fm.active ? "claude" : null },
            { sync: false },
          );
        }
      } catch {}
    };
    pull();
    const id = setInterval(pull, 15000);

    return () => {
      alive = false;
      window.removeEventListener(EVENT, onLocal);
      cleanup();
      clearInterval(id);
    };
  }, []);

  const update = useCallback((patch: Partial<FocusModeState>) => writeFocusMode(patch), []);
  return [state, update];
}
