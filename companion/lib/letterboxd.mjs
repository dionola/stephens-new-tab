import fs from "node:fs/promises";
import path from "node:path";

const BASE = "https://letterboxd.com";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0";

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };

export function decodeEntities(s) {
  if (!s) return s;
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+|#39);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const attr = (tag, name) => {
  const m = new RegExp(`${name}="([^"]*)"`).exec(tag);
  return m ? decodeEntities(m[1]) : null;
};

/** Split "Dune: Part Two (2024)" into name/year. */
export function splitNameYear(full) {
  const m = /^(.*)\s\((\d{4})\)$/.exec(full || "");
  return m ? { title: m[1], year: Number(m[2]) } : { title: full, year: null };
}

/**
 * Parse one watchlist page.
 * @returns {{ films: {slug:string,title:string,year:number|null,link:string}[], lastPage: number }}
 */
export function parseWatchlistPage(html) {
  const films = [];
  const seen = new Set();
  const re = /<div[^>]*data-item-slug="[^"]*"[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[0];
    const slug = attr(tag, "data-item-slug");
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    const full = attr(tag, "data-item-full-display-name") || attr(tag, "data-item-name");
    const { title, year } = splitNameYear(full);
    films.push({ slug, title, year, link: `${BASE}/film/${slug}/` });
  }
  let lastPage = 1;
  const pageRe = /\/watchlist\/page\/(\d+)\//g;
  while ((m = pageRe.exec(html))) lastPage = Math.max(lastPage, Number(m[1]));
  const isPrivate = /This (member|profile).{0,40}private/i.test(html);
  return { films, lastPage, isPrivate };
}

/** Upgrade a 1200x675 backdrop URL to a larger variant. */
export function upgradeBackdrop(url, w = 1920, h = 1080) {
  if (!url) return null;
  return url.replace(/-\d+-\d+-\d+-\d+-crop/, `-${w}-${w}-${h}-${h}-crop`);
}

function parseDuration(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?/.exec(iso || "");
  if (!m) return null;
  return (Number(m[1] || 0) * 60 + Number(m[2] || 0)) || null;
}

/** Parse a film page for display metadata. */
export function parseFilmPage(html, slug) {
  let ld = {};
  const ldm = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
  if (ldm) {
    const json = ldm[1].replace(/\/\*\s*<!\[CDATA\[\s*\*\//, "").replace(/\/\*\s*\]\]>\s*\*\//, "");
    try {
      ld = JSON.parse(json);
    } catch {}
  }
  const backdropAttr = /data-backdrop="([^"]+)"/.exec(html);
  const ogImage = /<meta property="og:image" content="([^"]+)"/.exec(html);
  let backdrop = backdropAttr ? decodeEntities(backdropAttr[1]) : null;
  if (!backdrop && ogImage && ogImage[1].includes("/sm/upload/")) backdrop = decodeEntities(ogImage[1]);
  const titleMeta = /<meta property="og:title" content="([^"]+)"/.exec(html);
  const { title, year } = splitNameYear(decodeEntities(titleMeta?.[1] || ld.name || slug));
  const yearLink = /href="\/films\/year\/(\d{4})\/"/.exec(html);
  const runtimeM = /(\d+)&nbsp;mins/.exec(html);
  const tagline = /<h4 class="tagline">([^<]*)/.exec(html);
  const genres = [];
  const genreRe = /href="\/films\/genre\/([a-z-]+)\/"[^>]*>([^<]+)</g;
  let g;
  while ((g = genreRe.exec(html)) && genres.length < 4) {
    const name = decodeEntities(g[2]).trim();
    if (!genres.includes(name)) genres.push(name);
  }
  const tmdb = /data-tmdb-id="(\d+)"/.exec(html);
  const rating = ld.aggregateRating?.ratingValue ?? null;
  return {
    slug,
    title,
    year: year ?? (yearLink ? Number(yearLink[1]) : null),
    link: `${BASE}/film/${slug}/`,
    backdrop: upgradeBackdrop(backdrop),
    backdropSmall: backdrop,
    poster: ld.image || null,
    directors: (ld.director || []).map((d) => d.name).filter(Boolean),
    actors: (ld.actor || []).slice(0, 4).map((a) => a.name),
    synopsis: decodeEntities(ld.description || null),
    tagline: tagline ? decodeEntities(tagline[1]).trim() || null : null,
    runtime: runtimeM ? Number(runtimeM[1]) : parseDuration(ld.duration),
    rating: rating != null ? Math.round(Number(rating) * 100) / 100 : null,
    ratingCount: ld.aggregateRating?.ratingCount ?? null,
    genres,
    tmdbId: tmdb ? Number(tmdb[1]) : null,
  };
}

/** Promise pool with bounded concurrency. */
async function pool(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      try {
        results[idx] = await fn(items[idx], idx);
      } catch (e) {
        results[idx] = undefined;
      }
    }
  });
  await Promise.all(workers);
  return results;
}

/**
 * Letterboxd provider: scrapes the public watchlist and film pages.
 * Film metadata is cached on disk for 30 days; the watchlist for `ttl`.
 */
export function createLetterboxd({
  fetchImpl = globalThis.fetch,
  cacheDir,
  ttl = 6 * 60 * 60_000,
  filmTtl = 30 * 24 * 60 * 60_000,
  maxPages = 20,
  concurrency = 4,
  blocking = false,
} = {}) {
  const cacheFile = cacheDir ? path.join(cacheDir, "letterboxd-cache.json") : null;
  let store = { watchlists: {}, films: {} };
  let loaded = false;
  const inflight = new Map();

  async function load() {
    if (loaded || !cacheFile) return;
    loaded = true;
    try {
      store = JSON.parse(await fs.readFile(cacheFile, "utf8"));
    } catch {}
    store.watchlists ??= {};
    store.films ??= {};
  }
  let saveTimer = null;
  function save() {
    if (!cacheFile) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await fs.mkdir(path.dirname(cacheFile), { recursive: true });
      await fs.writeFile(cacheFile, JSON.stringify(store));
    }, 200);
  }

  async function get(url) {
    const res = await fetchImpl(url, { headers: { "User-Agent": UA, Accept: "text/html" } });
    if (res.status === 404) {
      const err = new Error("Not found");
      err.code = "not_found";
      throw err;
    }
    if (!res.ok) throw new Error(`Letterboxd responded ${res.status}`);
    return res.text();
  }

  async function film(slug) {
    await load();
    const cached = store.films[slug];
    if (cached && Date.now() - cached.fetchedAt < filmTtl) return cached;
    const html = await get(`${BASE}/film/${encodeURIComponent(slug)}/`);
    const parsed = { ...parseFilmPage(html, slug), fetchedAt: Date.now() };
    store.films[slug] = parsed;
    save();
    return parsed;
  }

  async function fetchWatchlist(user) {
    const first = parseWatchlistPage(await get(`${BASE}/${encodeURIComponent(user)}/watchlist/`));
    let films = [...first.films];
    const pages = Math.min(first.lastPage, maxPages);
    for (let p = 2; p <= pages; p++) {
      const page = parseWatchlistPage(
        await get(`${BASE}/${encodeURIComponent(user)}/watchlist/page/${p}/`),
      );
      films.push(...page.films);
    }
    return { films, isPrivate: first.isPrivate && films.length === 0 };
  }

  const hydrating = new Set(); // watchlists whose film details are being fetched in this process

  async function refresh(user) {
    const key = user.toLowerCase();
    if (inflight.has(key)) return inflight.get(key);
    const p = (async () => {
      const wl = await fetchWatchlist(user);
      // Merge whatever film details are already cached; fetch the rest in the
      // background so a large first-time watchlist returns immediately.
      const films = wl.films.map((f) => ({ ...f, ...(store.films[f.slug] || {}) }));
      const entry = { films, fetchedAt: Date.now(), isPrivate: wl.isPrivate, pending: 0 };
      const missing = films.filter((f) => !store.films[f.slug] || Date.now() - store.films[f.slug].fetchedAt > filmTtl);
      entry.pending = missing.length;
      store.watchlists[key] = entry;
      save();
      if (missing.length) {
        hydrating.add(key);
        const hydrate = pool(missing, concurrency, async (f) => {
          const d = await film(f.slug);
          Object.assign(f, d);
          entry.pending--;
        }).then(() => {
          entry.pending = 0;
          save();
        }).finally(() => hydrating.delete(key));
        if (blocking) await hydrate;
      }
      return entry;
    })().finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  }

  return {
    async watchlist(user, { fresh = false } = {}) {
      if (!user || !/^[A-Za-z0-9_-]{1,40}$/.test(user)) {
        const err = new Error("Invalid Letterboxd username");
        err.code = "bad_request";
        throw err;
      }
      await load();
      const key = user.toLowerCase();
      const cached = store.watchlists[key];
      if (cached && !fresh) {
        // Refresh when stale, or resume detail fetching that was interrupted
        // (e.g. the companion restarted mid-hydration).
        const interrupted = cached.pending > 0 && !hydrating.has(key);
        if (Date.now() - cached.fetchedAt > ttl || interrupted) refresh(user).catch(() => {});
        return { user, ...cached };
      }
      return { user, ...(await refresh(user)) };
    },
    film,
  };
}
