import { buildSearchUrl, cleanArtist, shortCaption, isScenery, parsePhotos, stripHtml, titleFromFile } from "./api";
import { ALL_TOPICS, topicByKey } from "./topics";

describe("places api", () => {
  it("strips html and derives titles from file names", () => {
    expect(stripHtml('<a href="x">Jane</a> &amp; co')).toBe("Jane & co");
    expect(titleFromFile("File:Lake_Bled_from_the_Mountain.jpg")).toBe("Lake Bled from the Mountain");
  });

  it("reduces licence blurbs to a name", () => {
    expect(cleanArtist("This Photo was taken by Wolfgang Moroder. Feel free to use my photos")).toBe("Wolfgang Moroder");
    expect(cleanArtist("Diego Delso")).toBe("Diego Delso");
    expect(cleanArtist("NASA, ESA, J. Clarke (Boston University). Hubble")).toBe("NASA, ESA, J. Clarke (Boston University)");
    expect(cleanArtist(null)).toBeUndefined();
  });

  it("filters out specimens and non-scenery", () => {
    expect(isScenery("Faneca (Trisopterus luscus), Parque natural de la Arrábida")).toBe(false);
    expect(isScenery("Japan Airlines 777 Engine Failure")).toBe(false);
    expect(isScenery("Puente de Don Luis I, Oporto, Portugal")).toBe(true);
    expect(isScenery("Iceland Poppy Papaver nudicaule 'Champagne Bubbles'", true)).toBe(false);
    expect(isScenery("Iceland Poppy Papaver nudicaule 'Champagne Bubbles'")).toBe(true); // fine for nature topics
    expect(isScenery("Skógafoss waterfall, Iceland", true)).toBe(true);
  });

  it("keeps only landscape images", () => {
    const page = (id: number, w: number, h: number, title = `File:P${id}.jpg`) => ({
      pageid: id,
      title,
      imageinfo: [{ thumburl: `https://u/${id}`, width: w, height: h, descriptionurl: "https://c", extmetadata: {} }],
    });
    const body = { query: { pages: { 1: page(1, 4000, 2000), 2: page(2, 2000, 3000), 3: { pageid: 3, title: "x" } } } };
    expect(parsePhotos(body, "t").map((p) => p.id)).toEqual(["1"]);
  });

  it("builds a Commons featured-pictures query", () => {
    const url = new URL(buildSearchUrl("Iceland", 1920, 0));
    expect(url.hostname).toBe("commons.wikimedia.org");
    expect(url.searchParams.get("gsrsearch")).toContain("Featured_pictures");
    expect(url.searchParams.get("origin")).toBe("*");
  });

  it("has unique topic keys that resolve", () => {
    const keys = ALL_TOPICS.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThan(100);
    expect(topicByKey(keys[0])?.key).toBe(keys[0]);
  });
});

describe("shortCaption", () => {
  it("turns file captions into headlines", () => {
    expect(shortCaption("018 Human looking at the stars during Perseids with the Milky Way in the background Photo by Giles Laurent")).toBe(
      "Human looking at the stars during Perseids",
    );
    expect(shortCaption("Orion Nebula - Hubble 2006 mosaic 18000")).toBe("Orion Nebula - Hubble");
    expect(shortCaption("Total solar eclipse")).toBe("Total solar eclipse");
  });
});

describe("shortCaption natural breaks", () => {
  it("cuts at a dash or comma before falling back to an ellipsis", () => {
    expect(shortCaption("Dyrhólaey Peninsula - view from Road number 218 towards the sea")).toBe("Dyrhólaey Peninsula");
    expect(shortCaption("Raftsundet, Lofoten, with Trolltindan in the morning light over water")).toBe("Raftsundet");
    expect(shortCaption("Short title - fine")).toBe("Short title - fine");
    expect(shortCaption("View of sunset over Eyjafjörður from the shore near Akureyri in June")).toBe("View of sunset over Eyjafjörður from the shore");
  });
});
