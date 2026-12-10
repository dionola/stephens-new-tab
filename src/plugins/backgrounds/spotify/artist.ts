/**
 * Artist photos for the Spotify background, from Wikipedia/Wikimedia Commons
 * (no API key, CORS-enabled). Pure helpers are exported for unit tests.
 */
import { cleanArtist, stripHtml } from "../places/api";

export type ArtistPhoto = {
  src: string;
  width: number;
  height: number;
  page: string;
  credit: string | null;
  license: string | null;
  portrait: boolean;
};

export type ArtistResult = { artist: string; wikiTitle: string | null; photos: ArtistPhoto[]; at: number };

const MUSIC =
  /\b(singer|musician|band|rapper|songwriter|composer|dj|producer|duo|trio|group|artist|orchestra|ensemble|guitarist|pianist|drummer|vocalist|record)\b/i;

const SUFFIXES = ["", "(musician)", "(band)", "(singer)", "(rapper)", "(American band)", "(British band)", "(English band)", "(duo)", "(group)", "(DJ)"];

/** First credited artist: "Clairo, Lorde" / "A & B" / "A feat. B" → "Clairo". */
export function primaryArtist(artist: string): string {
  return artist.split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bwith\b|\bx\b)\s*/i)[0].trim() || artist.trim();
}

export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const candidateTitles = (artist: string) => SUFFIXES.map((s) => `${artist} ${s}`.trim());

export const isMusicDescription = (d: string | undefined | null) => !!d && MUSIC.test(d);

type Page = { title: string; description?: string; missing?: string };

/** Music pages among the candidates, exact title first. */
export function musicPages(pages: Page[], artist: string): string[] {
  return pages
    .filter((p) => !("missing" in p) && isMusicDescription(p.description))
    .sort((a, b) => Number(normalize(b.title) === normalize(artist)) - Number(normalize(a.title) === normalize(artist)))
    .map((p) => p.title);
}

const SKIP = /\b(cover|single|album|logo|signature|advert|poster|ticket|flyer|map|chart|autograph|sleeve|vinyl)\b/i;

type ImagePage = {
  title: string;
  imageinfo?: {
    thumburl?: string;
    url: string;
    width: number;
    height: number;
    mime?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: string }>;
  }[];
};

/**
 * Keep large JPEG photos whose filename names the artist (pages also carry
 * photos of venues, schools, collaborators…), landscape first, biggest first.
 */
export function rankImages(pages: ImagePage[], artist: string, minLandscapeWidth = 1600): ArtistPhoto[] {
  const name = normalize(artist);
  const tokens = name.split(" ").filter((t) => t.length > 1);
  return pages
    .flatMap((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii || ii.mime !== "image/jpeg") return [];
      const file = normalize(p.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, ""));
      const named = file.includes(name) || (tokens.length > 1 && tokens.every((t) => file.includes(t)));
      if (!named || SKIP.test(p.title)) return [];
      // Only real, wide photos: they fill the screen without cropping a face away.
      const portrait = ii.height > ii.width / 1.2;
      if (portrait || ii.width < minLandscapeWidth) return [];
      const meta = ii.extmetadata ?? {};
      const credit = (meta.Artist?.value && cleanArtist(stripHtml(meta.Artist.value))) || null;
      return [
        {
          src: ii.thumburl ?? ii.url,
          width: ii.width,
          height: ii.height,
          page: ii.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,
          credit,
          license: meta.LicenseShortName?.value ?? null,
          portrait,
        },
      ];
    })
    .sort((a, b) => b.width - a.width);
}

/** A stable photo for a track (same song → same photo; next song → maybe another). */
export function photoForTrack(photos: ArtistPhoto[], trackId: string): ArtistPhoto | null {
  const pool = photos.filter((p) => !p.portrait);
  if (!pool.length) return null;
  let h = 0;
  for (const c of trackId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

const WIKI = "https://en.wikipedia.org/w/api.php?format=json&origin=*&";

async function wiki(params: string, signal?: AbortSignal) {
  const res = await fetch(WIKI + params, { signal });
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
  return res.json();
}

/** Find the artist's Wikipedia page, using the album to break ties ("Low", "Air"). */
async function findPage(artist: string, album: string | null, signal?: AbortSignal): Promise<string | null> {
  const titles = candidateTitles(artist).map(encodeURIComponent).join("|");
  const d = await wiki(`action=query&redirects=1&prop=description&titles=${titles}`, signal);
  const found = musicPages(Object.values(d.query?.pages ?? {}) as Page[], artist);
  if (found.length <= 1 || !album) return found[0] ?? null;
  const s = await wiki(`action=query&list=search&srlimit=10&srsearch=${encodeURIComponent(`"${album}" "${artist}"`)}`, signal);
  const hits: string[] = (s.query?.search ?? []).map((r: { title: string }) => r.title);
  return found.find((t) => hits.includes(t)) ?? found[0];
}

const II = "prop=imageinfo&iiprop=url|size|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName";

/** Commons file search for the artist. Ambiguous names ("Air") need a music word too. */
export function commonsQuery(name: string, wikiTitle: string): string {
  const q = `intitle:"${name.replace(/"/g, "")}" filetype:bitmap`;
  return /\(.+\)$/.test(wikiTitle) ? `${q} concert OR live OR festival OR performing OR band OR tour` : q;
}

export async function fetchArtistPhotos(artist: string, album: string | null, width: number, signal?: AbortSignal): Promise<ArtistResult> {
  const name = primaryArtist(artist);
  // Only search once Wikipedia confirms this is a musician, so "Low" doesn't fetch lamps.
  const title = await findPage(name, album, signal);
  if (!title) return { artist: name, wikiTitle: null, photos: [], at: Date.now() };
  const [page, commons] = await Promise.all([
    wiki(`action=query&generator=images&gimlimit=60&${II}&iiurlwidth=${width}&titles=${encodeURIComponent(title)}`, signal).catch(() => ({})),
    fetch(
      `https://commons.wikimedia.org/w/api.php?format=json&origin=*&action=query&generator=search&gsrnamespace=6&gsrlimit=50&gsrsearch=${encodeURIComponent(
        commonsQuery(name, title),
      )}&${II}&iiurlwidth=${width}`,
      { signal },
    )
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
  ]);
  const pages = [...Object.values((page as any).query?.pages ?? {}), ...Object.values((commons as any).query?.pages ?? {})] as ImagePage[];
  const seen = new Set<string>();
  const photos = rankImages(pages, name)
    .filter((p) => !seen.has(p.src) && !!seen.add(p.src))
    .slice(0, 40);
  return { artist: name, wikiTitle: title, photos, at: Date.now() };
}

// Small localStorage cache so each artist is looked up at most once a month.
const KEY = "tablissPlus.artistPhotos.v2";
const TTL = 30 * 86_400_000;

export function cachedArtist(artist: string): ArtistResult | null {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "{}");
    const hit = all[normalize(primaryArtist(artist))];
    return hit && Date.now() - hit.at < TTL ? hit : null;
  } catch {
    return null;
  }
}

export function storeArtist(r: ArtistResult) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "{}");
    all[normalize(r.artist)] = r;
    const keys = Object.keys(all);
    if (keys.length > 300) for (const k of keys.sort((a, b) => all[a].at - all[b].at).slice(0, keys.length - 300)) delete all[k];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}
