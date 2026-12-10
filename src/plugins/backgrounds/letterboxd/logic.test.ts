import { Film, defaultData, current, eligible, formatRuntime, mergeFilms, shouldRotate, shuffle, step } from "./logic";

const film = (slug: string, extra: Partial<Film> = {}): Film => ({ slug, title: slug, year: 2024, link: "", backdrop: `https://img/${slug}`, ...extra });
const films = [film("a"), film("b", { backdrop: null }), film("c", { runtime: 200 }), film("d", { runtime: 95 })];
const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

describe("letterboxd", () => {
  it("filters by backdrop and runtime", () => {
    expect(eligible(films, { requireBackdrop: true, maxRuntime: 0 }).map((f) => f.slug)).toEqual(["a", "c", "d"]);
    expect(eligible(films, { requireBackdrop: false, maxRuntime: 120 }).map((f) => f.slug)).toEqual(["d"]); // unknown runtime is excluded when a max is set; b has no image at all
  });

  it("shuffles without losing items", () => {
    const out = shuffle([1, 2, 3, 4, 5], seq(0.1, 0.9, 0.5, 0.3));
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("keeps the current film when merging a refreshed watchlist", () => {
    const first = mergeFilms(undefined, "u", films, 1);
    const cur = current(first, { ...defaultData, username: "u" })!;
    const second = mergeFilms(first, "u", [...films, film("e")], 2);
    expect(current(second, { ...defaultData, username: "u" })!.film.slug).toBe(cur.film.slug);
    expect(second.order).toContain("e");
  });

  it("steps forwards and backwards with wrap-around", () => {
    const c = mergeFilms(undefined, "u", films, 1);
    const data = { ...defaultData, username: "u", requireBackdrop: false };
    const first = current(c, data)!;
    const back = current(step(c, data, -1, 2), data)!;
    const fwd = current(step(step(c, data, -1, 2), data, 1, 3), data)!;
    expect(back.film.slug).not.toBe(first.film.slug);
    expect(fwd.film.slug).toBe(first.film.slug);
  });

  it("rotates on a fresh tab when interval is 0, otherwise by time", () => {
    const c = { ...mergeFilms(undefined, "u", films, 0), rotatedAt: 0 };
    expect(shouldRotate(c, { ...defaultData, interval: 0 }, 1000, true)).toBe(true);
    expect(shouldRotate(c, { ...defaultData, interval: 0, paused: true }, 1000, true)).toBe(false);
    expect(shouldRotate(c, { ...defaultData, interval: 60 }, 30 * 60_000, true)).toBe(false);
    expect(shouldRotate(c, { ...defaultData, interval: 60 }, 61 * 60_000, true)).toBe(true);
  });

  it("formats runtimes", () => {
    expect(formatRuntime(95)).toBe("1h 35m");
    expect(formatRuntime(45)).toBe("45m");
    expect(formatRuntime(null)).toBeNull();
  });
});
