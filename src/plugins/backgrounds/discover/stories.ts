import { Photo, fetchPhotos, shortCaption } from "../places/api";
import { imageWidth } from "../places/Places";
import { ALL_TOPICS } from "../places/topics";
import { shuffle } from "../letterboxd/logic";
import { N5_KANJI, Kanji } from "../../shared/decks/n5kanji";
import { COUNTRIES, Country, flagUrl, mapUrl } from "./data/countries";
import { WORDS, Word } from "./data/words";

export type StoryKind = "country" | "art" | "space" | "history" | "word" | "kanji" | "personal";

export const STORY_KINDS: { key: StoryKind; name: string; description: string }[] = [
  { key: "country", name: "Country spotlight", description: "Photo, flag, map, food and fun facts" },
  { key: "art", name: "Masterpiece", description: "Public-domain art from the Art Institute of Chicago" },
  { key: "space", name: "Space", description: "NASA Astronomy Picture of the Day" },
  { key: "history", name: "On this day", description: "Something that happened on today's date" },
  { key: "word", name: "Word of the day", description: "A beautiful or rare word" },
  { key: "kanji", name: "Kanji", description: "A JLPT N5 kanji with readings" },
  { key: "personal", name: "Your day", description: "Focus, reminders, next event, streaks" },
];

export type Food = { title: string; image: string | null; extract: string | null; url: string };

export type Story =
  | { kind: "country"; bg: Photo | null; country: Country; flag: string; map: string; foods: Food[]; facts: string[] }
  | { kind: "art"; image: string; title: string; artist: string; date: string; medium: string | null; url: string; place: string | null }
  | { kind: "space"; image: string; title: string; explanation: string; date: string; credit: string | null; source?: "apod" | "commons" }
  | { kind: "history"; bg: Photo | null; year: number; text: string; page: { title: string; extract: string | null; image: string | null; url: string } | null }
  | { kind: "word"; bg: Photo | null; word: Word }
  | { kind: "kanji"; bg: Photo | null; kanji: Kanji }
  | { kind: "personal"; bg: Photo | null };

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

export function pickKind(weights: Partial<Record<StoryKind, number>>, random = Math.random): StoryKind | null {
  const entries = (Object.entries(weights) as [StoryKind, number][]).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (!total) return null;
  let r = random() * total;
  for (const [k, w] of entries) {
    if ((r -= w) < 0) return k;
  }
  return entries[entries.length - 1][0];
}

async function photo(query: string, label: string): Promise<Photo | null> {
  try {
    return pick(await fetchPhotos(query, label, imageWidth())) ?? null;
  } catch {
    return null;
  }
}

const scenic = () => {
  const t = pick(ALL_TOPICS.filter((x) => !/Countries|Cities/.test(x.name)));
  return photo(t.query, t.name);
};

async function wikiSummary(title: string) {
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
  if (!res.ok) throw new Error("wiki");
  const j = await res.json();
  return {
    title: (j.title as string).replace(/ \(.*\)$/, ""),
    image: (j.thumbnail?.source as string) ?? null,
    extract: (j.extract as string) ?? null,
    url: (j.content_urls?.desktop?.page as string) ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
  };
}

const LOADERS: Record<StoryKind, () => Promise<Story>> = {
  async country() {
    const country = pick(COUNTRIES);
    const [bg, foods] = await Promise.all([
      photo(country.photos ?? `intitle:"${country.name}"`, country.name),
      Promise.all(country.foods.map((f) => wikiSummary(f).catch(() => ({ title: f.replace(/ \(.*\)$/, ""), image: null, extract: null, url: "" })))),
    ]);
    return { kind: "country", bg, country, flag: flagUrl(country.code), map: mapUrl(country), foods, facts: shuffle(country.facts).slice(0, 2) };
  },

  async art() {
    const page = 1 + Math.floor(Math.random() * 25);
    const res = await fetch(
      "https://api.artic.edu/api/v1/artworks/search?" +
        new URLSearchParams({
          q: pick(["landscape", "painting", "impressionism", "portrait", "still life", "city", "sea", "garden", "japanese print"]),
          "query[term][is_public_domain]": "true",
          fields: "id,title,image_id,artist_title,artist_display,date_display,medium_display,place_of_origin",
          limit: "12",
          page: String(page),
        }),
    );
    const body = await res.json();
    const art = pick((body.data as any[]).filter((a) => a.image_id));
    if (!art) throw new Error("no art");
    return {
      kind: "art",
      image: `https://www.artic.edu/iiif/2/${art.image_id}/full/1686,/0/default.jpg`,
      title: art.title,
      artist: art.artist_title || (art.artist_display || "Unknown artist").split("\n")[0],
      date: art.date_display,
      medium: art.medium_display ?? null,
      place: art.place_of_origin ?? null,
      url: `https://www.artic.edu/artworks/${art.id}`,
    };
  },

  async space() {
    try {
      const res = await fetch("https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY&count=5&thumbs=true", { signal: AbortSignal.timeout(4000) });
      if (!res.ok) throw new Error("apod");
      const items = (await res.json()) as any[];
      const a = items.find((x) => x.media_type === "image" && (x.hdurl || x.url));
      if (!a) throw new Error("no apod image");
      return { kind: "space", image: a.hdurl || a.url, title: a.title, explanation: a.explanation, date: a.date, credit: a.copyright?.trim() ?? null };
    } catch {
      // NASA's DEMO_KEY API is often rate-limited or down: fall back to
      // Wikimedia Commons featured astronomy photographs.
      const q = pick(["nebula", "galaxy", "Milky Way", "aurora", "Moon", "star cluster", "eclipse"]);
      const photos = await fetchPhotos(q, "space", imageWidth());
      const p = pick(photos);
      if (!p) throw new Error("no space photo");
      return { kind: "space", image: p.src, title: shortCaption(p.title), explanation: "", date: "", credit: p.artist ?? null, source: "commons" };
    }
  },

  async history() {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const [res, bg] = await Promise.all([fetch(`https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/selected/${mm}/${dd}`), scenic()]);
    const body = await res.json();
    const ev = pick((body.selected as any[]).filter((e) => e.pages?.length));
    const p = ev.pages.find((x: any) => x.thumbnail) ?? ev.pages[0];
    return {
      kind: "history",
      bg,
      year: ev.year,
      text: ev.text,
      page: p
        ? {
            title: p.normalizedtitle ?? p.titles?.normalized ?? p.title,
            extract: p.extract ?? null,
            image: p.thumbnail?.source ?? null,
            url: p.content_urls?.desktop?.page ?? "",
          }
        : null,
    };
  },

  async word() {
    return { kind: "word", bg: await scenic(), word: pick(WORDS) };
  },

  async kanji() {
    return { kind: "kanji", bg: await photo(pick(['intitle:"Kyoto"', 'intitle:"Tokyo"', "Japanese garden", 'intitle:"Fuji"', 'intitle:"Japan" temple']), "Japan"), kanji: pick(N5_KANJI) };
  },

  async personal() {
    return { kind: "personal", bg: await scenic() };
  },
};

/** Load a story of a random enabled kind, falling back to other kinds on failure. */
/** A slow API should never leave the new tab blank: give up and try another story. */
const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);

export async function loadStory(weights: Partial<Record<StoryKind, number>>): Promise<Story> {
  const tried = new Set<StoryKind>();
  const w = { ...weights };
  for (let i = 0; i < 4; i++) {
    const kind = pickKind(w);
    if (!kind) break;
    try {
      return await withTimeout(LOADERS[kind](), 6000);
    } catch {
      tried.add(kind);
      w[kind] = 0;
    }
  }
  return LOADERS.word();
}

/** All image URLs a story will display (for preloading). */
export function storyImages(s: Story): string[] {
  switch (s.kind) {
    case "country":
      return [s.bg?.src, s.flag, s.map, ...s.foods.map((f) => f.image)].filter(Boolean) as string[];
    case "art":
    case "space":
      return [s.image];
    case "history":
      return [s.bg?.src, s.page?.image].filter(Boolean) as string[];
    default:
      return [s.bg?.src].filter(Boolean) as string[];
  }
}
