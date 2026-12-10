import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SCRIPT = path.join(here, "..", "native", "garmin.py");
export const VENV_PYTHON = path.join(os.homedir(), ".tabliss-companion", "venv", "bin", "python");

/** Run the Garmin helper and parse its JSON output. */
export function pythonRunner({ python = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : "python3" } = {}) {
  return (args) =>
    new Promise((resolve, reject) => {
      execFile(python, [SCRIPT, ...args], { timeout: 60000 }, (err, stdout) => {
        let json;
        try {
          json = JSON.parse(stdout.trim().split("\n").pop() || "{}");
        } catch {
          return reject(Object.assign(new Error(err?.message || "Garmin helper failed"), { code: "error" }));
        }
        if (json.error) return reject(Object.assign(new Error(json.error), { code: json.code === "not_configured" ? "unavailable" : json.code }));
        resolve(json);
      });
    });
}

/** Summarise daily steps for the widget. */
export function summarize(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const today = sorted[sorted.length - 1] ?? null;
  const goal = today?.goal || 10000;
  let streak = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const d = sorted[i];
    if (d.steps >= (d.goal || goal)) streak++;
    else if (i !== sorted.length - 1) break; // today not reached yet doesn't break the streak
  }
  const avg = sorted.length ? Math.round(sorted.reduce((s, d) => s + d.steps, 0) / sorted.length) : 0;
  return { days: sorted, today, goal, streak, average: avg };
}

export function createGarmin({ run, ttl = 10 * 60_000 }) {
  let cache = null;
  let cachedAt = 0;
  let inflight = null;
  const refresh = () =>
    (inflight ??= run(["steps", "7"])
      .then((res) => {
        cache = summarize(res.days || []);
        cachedAt = Date.now();
        return cache;
      })
      .finally(() => (inflight = null)));
  return {
    async steps({ fresh = false } = {}) {
      if (!cache || fresh) await refresh();
      else if (Date.now() - cachedAt > ttl) refresh().catch(() => {});
      return { ...cache, cachedAt };
    },
  };
}
