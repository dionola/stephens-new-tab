// Pure helpers shared by the companion and the in-browser demo (no Node imports).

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


export function sortReminders(items) {
  const prioRank = (p) => (p === 0 ? 10 : p); // 1 = high in Reminders
  return [...items].sort((a, b) => {
    const ad = a.due ? Date.parse(a.due) : Infinity;
    const bd = b.due ? Date.parse(b.due) : Infinity;
    if (ad !== bd) return ad - bd;
    if (a.flagged !== b.flagged) return a.flagged ? -1 : 1;
    const ap = prioRank(a.priority);
    const bp = prioRank(b.priority);
    if (ap !== bp) return ap - bp;
    return a.name.localeCompare(b.name);
  });
}
