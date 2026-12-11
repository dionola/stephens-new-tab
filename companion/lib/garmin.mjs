// Steps from Garmin's official Personal API (read-only).
// The key is exchanged for a 24-hour token; both stay on this Mac.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const KEY_FILE = process.env.DIURNE_GARMIN_KEY_FILE || path.join(os.homedir(), ".diurne", "garmin-api-key");

const BASE = "https://personal.connectapi.garmin.com";
const TOKEN_PATH = "/personalapitoken-service/personal-api/personal-api-key/token";
const WINDOW = 28; // days per request
const MAX_WINDOWS = 13; // look back about a year for the last sync

const fail = (code, message) => Object.assign(new Error(message), { code });

/** Local calendar date, `ago` days back. */
const isoDay = (now, ago) => {
  const d = new Date(now);
  d.setDate(d.getDate() - ago);
  return d.toLocaleDateString("en-CA");
};

/** Expiry of a JWT in ms, or 0 if it can't be read. */
const expiry = (token) => {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url")).exp * 1000;
  } catch {
    return 0;
  }
};

export function apiClient({ keyFile = KEY_FILE, fetch = globalThis.fetch, now = Date.now } = {}) {
  let token = null;

  const call = async (url, init) => {
    const res = await fetch(BASE + url, { ...init, signal: AbortSignal.timeout(30000) });
    if (res.status === 401 || res.status === 403) {
      token = null;
      throw fail("permission_denied", "Garmin refused the API key. It may have expired: make a new one in Garmin Connect.");
    }
    if (!res.ok) throw fail("error", `Garmin returned ${res.status}`);
    return res;
  };

  const bearer = async () => {
    if (token && expiry(token) - now() > 3600_000) return token;
    let key = "";
    try {
      key = fs.readFileSync(keyFile, "utf8").trim();
    } catch {}
    if (!key) throw fail("unavailable", "Garmin isn't connected yet.");
    const res = await call(TOKEN_PATH, { method: "POST", headers: { Authorization: `ApiKey ${key}` } });
    return (token = (await res.text()).trim());
  };

  /** Recorded days between two dates, oldest first. Days with no data are dropped. */
  return async (start, end) => {
    const res = await call(`/usersummary-service/stats/steps/daily/${start}/${end}`, {
      headers: { Authorization: `Bearer ${await bearer()}`, Accept: "application/json" },
    });
    const body = await res.text();
    return (body ? JSON.parse(body) : [])
      .filter((d) => d.totalSteps != null)
      .map((d) => ({ date: d.calendarDate, steps: d.totalSteps, goal: d.stepGoal, distanceM: d.totalDistance ?? 0 }))
      .sort((a, b) => a.date.localeCompare(b.date));
  };
}

/**
 * Summarise recorded days for the widget.
 * `today` is null until the watch has synced today; `lastDate` is the newest day with data.
 */
export function summarize(recorded, now = Date.now()) {
  const byDate = new Map(recorded.map((d) => [d.date, d]));
  const lastDate = [...byDate.keys()].sort().pop() ?? null;
  const todayDate = isoDay(now, 0);
  const today = byDate.get(todayDate) ?? null;
  const goal = byDate.get(lastDate)?.goal || 10000;
  const calendar = Array.from({ length: WINDOW }, (_, i) => {
    const date = isoDay(now, WINDOW - 1 - i);
    return byDate.get(date) ?? { date, steps: 0, goal, distanceM: 0 };
  });
  let streak = 0;
  for (let i = calendar.length - 1; i >= 0; i--) {
    const d = calendar[i];
    if (d.steps >= (d.goal || goal)) streak++;
    else if (d.date !== todayDate) break; // today not reached yet doesn't break the streak
  }
  const days = calendar.slice(-7);
  const walked = days.filter((d) => byDate.has(d.date));
  const average = walked.length ? Math.round(walked.reduce((s, d) => s + d.steps, 0) / walked.length) : 0;
  return { days, today, goal, streak, average, lastDate };
}

export function createGarmin({ fetchDays = apiClient(), ttl = 10 * 60_000, now = Date.now } = {}) {
  let cache = null;
  let cachedAt = 0;
  let inflight = null;
  const load = async () => {
    // Walk back until there is data, so an unsynced watch can still say when it last synced.
    for (let i = 0; i < MAX_WINDOWS; i++) {
      const days = await fetchDays(isoDay(now(), i * WINDOW + WINDOW - 1), isoDay(now(), i * WINDOW));
      if (days.length) return summarize(days, now());
    }
    return summarize([], now());
  };
  const refresh = () =>
    (inflight ??= load()
      .then((res) => {
        cache = res;
        cachedAt = now();
        return cache;
      })
      .finally(() => (inflight = null)));
  return {
    async steps({ fresh = false } = {}) {
      if (!cache || fresh) await refresh();
      else if (now() - cachedAt > ttl) refresh().catch(() => {});
      return { ...cache, cachedAt };
    },
  };
}
