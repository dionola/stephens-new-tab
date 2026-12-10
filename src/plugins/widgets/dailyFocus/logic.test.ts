import { Data, archive, currentFocus, defaultData, mergeRemote, setFocus, streak, toggleDone } from "./logic";

const day = (text: string, date: string, done = false, updatedAt = 1) => ({ text, date, done, updatedAt });

describe("daily focus", () => {
  it("only returns today's focus", () => {
    const d: Data = { ...defaultData, focus: day("Ship it", "2026-12-09") };
    expect(currentFocus(d, "2026-12-10")).toBeNull();
    expect(currentFocus(d, "2026-12-09")?.text).toBe("Ship it");
  });

  it("sets, trims and clears focus, archiving yesterday's", () => {
    let d: Data = { ...defaultData, focus: day("Old", "2026-12-09", true) };
    d = setFocus(d, "  Write tests  ", "2026-12-10", 50);
    expect(d.focus).toEqual(day("Write tests", "2026-12-10", false, 50));
    expect(d.history.map((h) => h.text)).toEqual(["Old"]);
    expect(setFocus(d, "   ", "2026-12-10").focus).toBeNull();
  });

  it("does not archive the same day twice", () => {
    const d: Data = { ...defaultData, focus: day("Old", "2026-12-09"), history: [day("Old", "2026-12-09")] };
    expect(archive(d, "2026-12-10")).toHaveLength(1);
  });

  it("toggles done", () => {
    const d = setFocus(defaultData, "Run", "2026-12-10");
    expect(toggleDone(d).focus?.done).toBe(true);
    expect(toggleDone(toggleDone(d)).focus?.done).toBe(false);
    expect(toggleDone(defaultData)).toBe(defaultData);
  });

  it("merges a newer remote focus and ignores older or other-day ones", () => {
    const d = setFocus(defaultData, "Local", "2026-12-10", 100);
    expect(mergeRemote(d, { text: "Remote", updatedAt: 200 }, "2026-12-10")?.focus?.text).toBe("Remote");
    expect(mergeRemote(d, { text: "Stale", updatedAt: 50 }, "2026-12-10")).toBeNull();
    expect(mergeRemote(d, { text: "Yesterday", updatedAt: 999, date: "2026-12-09" }, "2026-12-10")).toBeNull();
    expect(mergeRemote(d, null, "2026-12-10")).toBeNull();
  });

  it("counts a streak of completed days ending today or yesterday", () => {
    const history = [day("a", "2026-12-09", true), day("b", "2026-12-08", true), day("c", "2026-12-06", true)];
    expect(streak({ ...defaultData, history, focus: day("t", "2026-12-10", true) }, "2026-12-10")).toBe(3);
    expect(streak({ ...defaultData, history, focus: day("t", "2026-12-10", false) }, "2026-12-10")).toBe(2);
    expect(streak({ ...defaultData, history: [] }, "2026-12-10")).toBe(0);
  });
});
