import { useCallback, useEffect, useRef, useState } from "react";

/** Default address of the local companion server (see /companion). */
export const DEFAULT_COMPANION_URL = "http://127.0.0.1:4747";

/** The companion URL can be overridden (e.g. by e2e tests) via localStorage. */
export function companionUrl(): string {
  try {
    return localStorage.getItem("tablissPlus.companionUrl") || DEFAULT_COMPANION_URL;
  } catch {
    return DEFAULT_COMPANION_URL;
  }
}

export class CompanionError extends Error {
  constructor(
    message: string,
    public code: string,
    public status = 0,
  ) {
    super(message);
  }
}

export async function companion<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(companionUrl() + path, {
      method: init.method ?? "GET",
      headers: { "Content-Type": "application/json", "X-Tabliss": "1" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new CompanionError(
      "Companion server isn't running",
      "offline",
    );
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new CompanionError(json.error || `Error ${res.status}`, json.code || "error", res.status);
  }
  return json as T;
}

export type CompanionState<T> = {
  data: T | undefined;
  error: CompanionError | undefined;
  loading: boolean;
  refresh: () => Promise<void>;
  setData: (data: T) => void;
};

/**
 * Poll a companion endpoint. Keeps the last good data on transient errors.
 * Polling pauses while the tab is hidden.
 */
export function useCompanion<T>(
  path: string | null,
  intervalMs: number,
  initial?: T,
): CompanionState<T> {
  const [data, setData] = useState<T | undefined>(initial);
  const [error, setError] = useState<CompanionError>();
  const [loading, setLoading] = useState(!!path);
  const pathRef = useRef(path);
  pathRef.current = path;

  const refresh = useCallback(async () => {
    const p = pathRef.current;
    if (!p) return;
    try {
      const result = await companion<T>(p);
      if (pathRef.current === p) {
        setData(result);
        setError(undefined);
      }
    } catch (e) {
      if (pathRef.current === p) setError(e as CompanionError);
    } finally {
      if (pathRef.current === p) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!path) return;
    setLoading(true);
    refresh();
    if (!intervalMs) return;
    const id = setInterval(() => {
      if (document.visibilityState !== "hidden") refresh();
    }, intervalMs);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [path, intervalMs]);

  return { data, error, loading, refresh, setData };
}
