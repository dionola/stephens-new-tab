import { migrateLegacyKeys } from "./legacyKeys";

class Mem implements Storage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

it("moves old keys once without overwriting new ones", () => {
  const s = new Mem();
  s.setItem("tablissPlus.companionUrl", "http://127.0.0.1:4747");
  s.setItem("tablissPlus.focusMode", "old");
  s.setItem("diurne.focusMode", "new");
  s.setItem("other", "x");
  migrateLegacyKeys(s);
  expect(s.getItem("diurne.companionUrl")).toBe("http://127.0.0.1:4747");
  expect(s.getItem("diurne.focusMode")).toBe("new");
  expect(s.getItem("tablissPlus.companionUrl")).toBeNull();
  expect(s.getItem("other")).toBe("x");
});
