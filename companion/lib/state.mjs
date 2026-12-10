import fs from "node:fs/promises";
import path from "node:path";

/**
 * Small persisted key/value state shared between the new tab, MCP tools and
 * Claude (daily focus, focus mode, a message pinned to the new tab).
 */
export const STATE_KEYS = {
  focus: (v) =>
    v === null ||
    (typeof v === "object" && typeof v.text === "string" && v.text.length <= 500),
  focusMode: (v) =>
    v === null || (typeof v === "object" && typeof v.active === "boolean"),
  message: (v) =>
    v === null || (typeof v === "object" && typeof v.text === "string" && v.text.length <= 2000),
};

export function validatePatch(patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw Object.assign(new Error("Patch must be an object"), { code: "bad_request" });
  }
  for (const [k, v] of Object.entries(patch)) {
    const check = STATE_KEYS[k];
    if (!check) throw Object.assign(new Error(`Unknown state key: ${k}`), { code: "bad_request" });
    if (!check(v)) throw Object.assign(new Error(`Invalid value for ${k}`), { code: "bad_request" });
  }
}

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
