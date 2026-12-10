export type Photo = {
  id: string;
  src: string;
  width: number;
  height: number;
  title: string;
  artist: string | null;
  license: string | null;
  page: string;
  topic: string;
};

const API = "https://commons.wikimedia.org/w/api.php";

/** Strip HTML tags/entities from Commons metadata. */
export function stripHtml(s: string | undefined | null): string | null {
  if (!s) return null;
  const text = s
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return text || null;
}

/** "File:Foo bar (2019).jpg" -> "Foo bar (2019)" */
export function titleFromFile(file: string): string {
  return file.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " ");
}

export function buildSearchUrl(query: string, width: number, offset = 0): string {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrsearch: `${query} incategory:Featured_pictures_on_Wikimedia_Commons filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "50",
    gsroffset: String(offset),
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: String(width),
    iiextmetadatafilter: "Artist|LicenseShortName|ObjectName",
  });
  return `${API}?${params}`;
}

/**
 * Background photos should be places, not specimens: drop titles with Latin
 * binomials "(Genus species)" and obvious non-scenery subjects.
 */
const NOT_SCENERY =
  /\([A-Z][a-z]+ [a-z]+\)|\b(fish|bird|insect|beetle|butterfly|moth|spider|crab|frog|lizard|snake|mask|engine|aircraft|airlines|portrait|painting|woodblock|scroll|khalili|coin|stamp|skull|fossil|specimen|museum|interior of a|peces|white-eye|macro)\b/i;

/** Extra filter for country/city topics: a title mentioning "Iceland" may be an Iceland poppy. */
const NOT_PLACE =
  /\b(poppy|papaver|flower|flowers|blossom|orchid|tulip|petal|leaf|leaves|mushroom|fungus|lichen|moss|close-up|closeup|detail of|food|dish|dog|cat|horse|sheep|cattle|pony|seal|puffin)\b/i;

export const isScenery = (title: string, strict = false) => !NOT_SCENERY.test(title) && !(strict && NOT_PLACE.test(title));

/**
 * Commons "Artist" is sometimes a whole licence paragraph. Reduce it to a name:
 * "This Photo was taken by Jane Doe. Feel free…" → "Jane Doe"; otherwise the
 * first line, capped at 48 characters.
 */
export function cleanArtist(artist?: string | null): string | undefined {
  if (!artist) return undefined;
  const by = artist.match(/(?:taken|photographed|created|made)\s+by\s+([^.,;\n]{2,48})/i);
  let name = (by ? by[1] : artist.split(/\n|;|(?<!\b[A-Z])\. /)[0]).trim();
  name = name.replace(/^(photo|image)\s*(by|:)\s*/i, "");
  if (name.length > 48) name = name.slice(0, 47).trimEnd() + "…";
  return name || undefined;
}

/** Parse a Commons response into landscape photos suitable for a background. */
/**
 * @param subject the topic is the subject itself (animals, food, art…), so don't
 *   drop non-scenery titles
 */
export function parsePhotos(body: any, topic: string, minAspect = 1.3, strict = false, subject = false): Photo[] {
  const pages = Object.values(body?.query?.pages ?? {}) as any[];
  return pages
    .map((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii?.thumburl) return null;
      const meta = ii.extmetadata ?? {};
      return {
        id: String(p.pageid),
        src: ii.thumburl as string,
        width: ii.width as number,
        height: ii.height as number,
        title: stripHtml(meta.ObjectName?.value) ?? titleFromFile(p.title),
        artist: cleanArtist(stripHtml(meta.Artist?.value)),
        license: stripHtml(meta.LicenseShortName?.value),
        page: ii.descriptionurl as string,
        topic,
      } as Photo;
    })
    .filter((p): p is Photo => !!p && p.width / p.height >= minAspect && (subject || isScenery(p.title, strict)));
}

export async function fetchPhotos(query: string, topic: string, width: number, subject = false): Promise<Photo[]> {
  const offset = Math.floor(Math.random() * 3) * 50;
  let res = await fetch(buildSearchUrl(query, width, offset));
  let body = await res.json();
  const strict = query.startsWith("intitle:");
  let photos = parsePhotos(body, topic, 1.3, strict, subject);
  if (photos.length < 4 && offset > 0) {
    res = await fetch(buildSearchUrl(query, width, 0));
    body = await res.json();
    photos = parsePhotos(body, topic, 1.3, strict, subject);
  }
  return photos;
}

/**
 * Commons titles are often file captions: "018 Human looking at the stars during
 * Perseids with the Milky Way in the background Photo by Giles Laurent".
 * Drop leading numbers, "photo by…" tails and dates; keep it headline-sized.
 */
export function shortCaption(title: string, max = 48): string {
  let t = title
    .replace(/^[\d\s._-]+(?=[A-Za-z])/, "")
    .replace(/\s*[-–,(]?\s*(photo(graph)?|image|taken)\s+by\b.*$/i, "")
    .replace(/\s*[-–,]?\s*\b(19|20)\d{2}([-_.]\d{2}){0,2}\b.*$/, "")
    .trim();
  // Prefer a natural break ("Dyrhólaey Peninsula - view from Road 218") over an ellipsis.
  if (t.length > max) {
    const head = t.split(/\s+[-–—|]\s+|,\s+|\s+\(/)[0].trim();
    if (head.length >= 8 && head.length <= max) return head;
    // …or just before a linking word ("View of sunset over Eyjafjörður | from Akureyri")
    const re = /\s(from|with|in|at|on|during|by|near|and|towards|seen|taken)\s/gi;
    let best = -1;
    for (let m = re.exec(t); m && m.index <= max; m = re.exec(t)) if (m.index >= 12) best = m.index;
    if (best > 0) return t.slice(0, best).replace(/[\s,;:–-]+$/, "");
  }
  if (t.length > max) {
    const cut = t.slice(0, max);
    t = cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[\s,;:–-]+$/, "").replace(/(\s+(with|the|of|in|and|at|on|a|an|during|from|to|by))+$/i, "") + "…";
  }
  return t || title.slice(0, max);
}
