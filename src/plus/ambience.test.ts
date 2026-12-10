import {
  ambienceClasses,
  defaultAmbience,
  hasLayers,
  nightDimAmount,
  withDefaults,
} from "./ambience";

const at = (h: number, m = 0) => new Date(2026, 11, 10, h, m);

describe("ambience", () => {
  it("does not dim during the day", () => {
    expect(nightDimAmount(at(7))).toBe(0);
    expect(nightDimAmount(at(13))).toBe(0);
    expect(nightDimAmount(at(19, 59))).toBe(0);
  });

  it("ramps in after 8pm and holds overnight", () => {
    expect(nightDimAmount(at(21))).toBeCloseTo(0.175);
    expect(nightDimAmount(at(23))).toBe(0.35);
    expect(nightDimAmount(at(3))).toBe(0.35);
    expect(nightDimAmount(at(6))).toBeCloseTo(0.175);
  });

  it("only marks idle when auto-hide is on", () => {
    expect(ambienceClasses({ ...defaultAmbience }, true)).toBe("");
    expect(ambienceClasses({ ...defaultAmbience, idleHide: 15 }, true)).toBe(
      "plus-idle",
    );
    expect(
      ambienceClasses(
        { ...defaultAmbience, drift: true, letterbox: true },
        false,
      ),
    ).toBe("plus-drift plus-letterbox");
  });

  it("fills defaults from partial or junk storage", () => {
    expect(withDefaults(undefined)).toEqual(defaultAmbience);
    expect(withDefaults("nope")).toEqual(defaultAmbience);
    expect(withDefaults({ grain: true }).grain).toBe(true);
    expect(hasLayers(withDefaults({ letterbox: true }))).toBe(false); // letterbox is a frame, not a layer
    expect(hasLayers(withDefaults({ vignette: true }))).toBe(true);
  });
});
