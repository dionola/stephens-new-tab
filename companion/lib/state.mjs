import fs from "node:fs/promises";
import path from "node:path";

export { STATE_KEYS, validatePatch } from "./common.mjs";
import { validatePatch } from "./common.mjs";

export function createState({ file, now = () => Date.now() }) {
  let state = null;
  async function load() {
    if (state) return state;
    try {
      state = JSON.parse(await fs.readFile(file, "utf8"));
    } catch {
      state = {};
    }
    return state;
  }
  return {
    async get() {
      return { ...(await load()) };
    },
    async patch(patch) {
      validatePatch(patch);
      await load();
      const ts = now();
      for (const [k, v] of Object.entries(patch)) {
        state[k] = v === null ? null : { ...v, updatedAt: ts };
      }
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(state, null, 2));
      return { ...state };
    },
  };
}
