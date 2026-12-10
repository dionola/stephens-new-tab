import { ArtistPhoto, candidateTitles, commonsQuery, isMusicDescription, musicPages, normalize, photoForTrack, primaryArtist, rankImages } from "./artist";

const img = (title: string, width: number, height: number, extra: Record<string, unknown> = {}) => ({
  title,
  imageinfo: [{ url: `https://x/${title}`, thumburl: `https://x/t/${title}`, width, height, mime: "image/jpeg", ...extra }],
});

describe("artist photos", () => {
  it("takes the first credited artist", () => {
    expect(primaryArtist("Clairo")).toBe("Clairo");
    expect(primaryArtist("Tyler, The Creator & Frank Ocean")).toBe("Tyler");
    expect(primaryArtist("Disclosure feat. Sam Smith")).toBe("Disclosure");
    expect(primaryArtist("Simon & Garfunkel")).toBe("Simon");
  });

  it("normalises accents and punctuation", () => {
    expect(normalize("Sigur Rós")).toBe("sigur ros");
    expect(normalize("AC/DC")).toBe("ac dc");
  });

  it("tries music disambiguations", () => {
    expect(candidateTitles("Air")).toContain("Air (band)");
    expect(candidateTitles("Air")[0]).toBe("Air");
  });

  it("keeps only music pages, exact title first", () => {
    const pages = [
      { title: "Air", description: "Mixture of gases" },
      { title: "Air (band)", description: "French music duo" },
      { title: "Air (rapper)", missing: "" },
      { title: "Clairo", description: "American singer–songwriter (born 1998)" },
    ];
    expect(musicPages(pages, "Air")).toEqual(["Air (band)", "Clairo"]);
    expect(musicPages(pages, "Clairo")[0]).toBe("Clairo");
    expect(isMusicDescription("English rock band")).toBe(true);
    expect(isMusicDescription("Town in Oxfordshire")).toBe(false);
  });

  it("keeps big photos that name the artist, landscape first", () => {
    const ranked = rankImages(
      [
        img("File:Radiohead New Jersey 2012.jpg", 4000, 3000),
        img("File:Abingdon School, Oxfordshire.jpg", 2551, 1197), // not named
        img("File:Radiohead Curfew advert.jpg", 2400, 1600), // advert
        img("File:Radiohead Coachella 2004 cropped.jpg", 1024, 446), // too small
        img("File:Radiohead portrait 2016.jpg", 2400, 3000), // portrait: dropped
        img("File:RadioheadMontreal170718-80.jpg", 6000, 3376),
        { title: "File:Radiohead logo.svg", imageinfo: [{ url: "x", width: 3000, height: 1000, mime: "image/svg+xml" }] },
      ],
      "Radiohead",
    );
    expect(ranked.map((p) => p.width)).toEqual([6000, 4000]);
    expect(ranked.every((p) => !p.portrait)).toBe(true);
    expect(ranked[0].src).toContain("/t/");
  });

  it("matches multi-word names by all their words", () => {
    expect(rankImages([img("File:Frank Ocean Flow Festival 2017.jpg", 4032, 3024)], "Frank Ocean")).toHaveLength(1);
    expect(rankImages([img("File:Frank Ocean 2022 Blonded.jpg", 3207, 4000)], "Frank Ocean")).toHaveLength(0);
    expect(rankImages([img("File:Ocean at dusk.jpg", 4000, 2000)], "Frank Ocean")).toHaveLength(0);
  });

  it("reads credit and licence", () => {
    const [p] = rankImages(
      [img("File:Clairo @ The Greek.jpg", 4500, 3000, { extmetadata: { Artist: { value: "<a href='x'>Raph_PH</a>" }, LicenseShortName: { value: "CC BY 2.0" } } })],
      "Clairo",
    );
    expect(p.credit).toBe("Raph_PH");
    expect(p.license).toBe("CC BY 2.0");
  });

  it("picks a stable photo per track, never a portrait", () => {
    const mk = (w: number, h: number, src: string): ArtistPhoto => ({ src, width: w, height: h, page: "", credit: null, license: null, portrait: h > w / 1.2 });
    const photos = [mk(4000, 3000, "a"), mk(3000, 2000, "b"), mk(2000, 3000, "p")];
    const pick = photoForTrack(photos, "spotify:track:1")!;
    expect(pick.portrait).toBe(false);
    expect(photoForTrack(photos, "spotify:track:1")).toBe(pick);
    expect(photoForTrack([mk(2000, 3000, "p")], "t")).toBeNull();
    expect(photoForTrack([], "t")).toBeNull();
  });

  it("adds music words to Commons searches for ambiguous names", () => {
    expect(commonsQuery("Clairo", "Clairo")).toBe('intitle:"Clairo" filetype:bitmap');
    expect(commonsQuery("Air", "Air (French band)")).toContain("concert OR live");
  });
});
