export type Film = {
  slug: string;
  title: string;
  year: number | null;
  link: string;
  backdrop?: string | null;
  poster?: string | null;
  directors?: string[];
  synopsis?: string | null;
  tagline?: string | null;
  runtime?: number | null;
  rating?: number | null;
  genres?: string[];
};

export type Data = {
  username: string;
  interval: number; // minutes; 0 = every new tab
  requireBackdrop: boolean;
  info: "full" | "minimal" | "hidden";
  kenBurns: boolean;
  maxRuntime: number; // 0 = any
  paused: boolean;
};

export const defaultData: Data = {
  username: "",
  interval: 0,
  requireBackdrop: true,
  info: "full",
  kenBurns: true,
  maxRuntime: 0,
  paused: false,
};

export type Cache = {
  user: string;
  films: Film[];
  order: string[]; // shuffled slugs
  cursor: number;
  rotatedAt: number;
  fetchedAt: number;
  pending?: number;
};

export function eligible(films: Film[], data: Pick<Data, "requireBackdrop" | "maxRuntime">): Film[] {
  return films.filter(
    (f) =>
      (data.requireBackdrop ? !!f.backdrop : !!(f.backdrop || f.poster)) &&
      (!data.maxRuntime || (f.runtime != null && f.runtime <= data.maxRuntime)),
  );
}

export function shuffle<T>(items: T[], random = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Merge a fresh film list into the cache, keeping the shuffled order stable
 * for films that are still on the watchlist and appending new ones.
 */
export function mergeFilms(cache: Cache | undefined, user: string, films: Film[], now: number, random = Math.random): Cache {
  const slugs = new Set(films.map((f) => f.slug));
  if (!cache || cache.user.toLowerCase() !== user.toLowerCase()) {
    return { user, films, order: shuffle([...slugs], random), cursor: 0, rotatedAt: now, fetchedAt: now };
  }
  const kept = cache.order.filter((s) => slugs.has(s));
  const added = shuffle([...slugs].filter((s) => !cache.order.includes(s)), random);
  const current = cache.order[cache.cursor];
  const order = [...kept, ...added];
  const cursor = Math.max(0, current && order.includes(current) ? order.indexOf(current) : Math.min(cache.cursor, order.length - 1));
  return { ...cache, films, order, cursor, fetchedAt: now };
}

/** The film at the cursor, skipping ones that aren't eligible. */
export function current(cache: Cache, data: Data): { film: Film; index: number; total: number } | null {
  const pool = eligible(cache.films, data);
  if (!pool.length) return null;
  const bySlug = new Map(pool.map((f) => [f.slug, f]));
  const order = cache.order.filter((s) => bySlug.has(s));
  if (!order.length) return null;
  const startSlug = cache.order[cache.cursor];
  let idx = order.indexOf(startSlug);
  if (idx === -1) {
    // cursor sits on an ineligible film; pick the next eligible one after it
    const after = cache.order.slice(cache.cursor).find((s) => bySlug.has(s));
    idx = after ? order.indexOf(after) : 0;
  }
  return { film: bySlug.get(order[idx])!, index: idx, total: order.length };
}

/** Move the cursor by `step` among eligible films (wraps around). */
export function step(cache: Cache, data: Data, delta: number, now: number): Cache {
  const pool = new Set(eligible(cache.films, data).map((f) => f.slug));
  const order = cache.order;
  if (!pool.size) return cache;
  let i = cache.cursor;
  for (let n = 0; n < order.length; n++) {
    i = (i + (delta >= 0 ? 1 : -1) + order.length) % order.length;
    if (pool.has(order[i])) break;
  }
  return { ...cache, cursor: i, rotatedAt: now };
}

export function shouldRotate(cache: Cache, data: Data, now: number, isFreshTab: boolean): boolean {
  if (data.paused) return false;
  if (data.interval === 0) return isFreshTab;
  return now - cache.rotatedAt >= data.interval * 60_000;
}

export function formatRuntime(min?: number | null): string | null {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}
