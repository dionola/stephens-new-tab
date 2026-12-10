import { COUNTRIES, flagUrl, mapUrl } from "./countries";
import { WORDS } from "./words";

describe("discover data", () => {
  it("every country has the fields the layout needs", () => {
    expect(COUNTRIES.length).toBeGreaterThanOrEqual(30);
    for (const c of COUNTRIES) {
      expect(c.name).toBeTruthy();
      expect(c.code).toMatch(/^([A-Z]{2}|SCOTLAND)$/);
      expect(c.foods.length).toBeGreaterThanOrEqual(2);
      expect(c.facts.length).toBeGreaterThanOrEqual(2);
      expect(flagUrl(c.code)).toMatch(/^https:\/\/flagcdn\.com\/[a-z-]+\.svg$/);
      expect(mapUrl(c)).toContain("Special:FilePath");
    }
  });
  it("words have definitions", () => {
    for (const w of WORDS) expect(w.definition).toBeTruthy();
  });
});
