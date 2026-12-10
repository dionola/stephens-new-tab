import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { OsaError, classify } from "./osa.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(here, "..", "native", "events.swift");

export function sortEvents(events) {
  return [...events].sort((a, b) => {
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    return Date.parse(a.start) - Date.parse(b.start);
  });
}

const exec = (cmd, args, timeout) =>
  new Promise((resolve, reject) =>
    execFile(cmd, args, { timeout, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const msg = (stderr || err.message || "").trim();
        return reject(new OsaError(msg, classify(msg)));
      }
      resolve(stdout);
    }),
  );

/**
 * Runs the EventKit helper (compiled from native/events.swift on first use).
 * JXA access to Calendar.app is far too slow for real calendars.
 */
export function nativeEventsRunner({ binDir = path.join(os.homedir(), ".tabliss-companion", "bin") } = {}) {
  const bin = path.join(binDir, "tabliss-events");
  let building = null;
  const ensure = async () => {
    const fresh =
      fs.existsSync(bin) && fs.statSync(bin).mtimeMs >= fs.statSync(SOURCE).mtimeMs;
    if (fresh) return;
    building ??= (async () => {
      fs.mkdirSync(binDir, { recursive: true });
      await exec("swiftc", ["-O", SOURCE, "-o", bin], 300000);
    })().finally(() => (building = null));
    await building;
  };
  return async (days) => {
    await ensure();
    return JSON.parse(await exec(bin, [String(days)], 60000));
  };
}

export function createCalendar({ events, ttl = 5 * 60_000, days = 2 }) {
  let cache = null;
  let cachedAt = 0;
  let inflight = null;
  const refresh = () => {
    if (!inflight) {
      inflight = events(days)
        .then((raw) => {
          cache = { events: sortEvents(raw || []) };
          cachedAt = Date.now();
          return cache;
        })
        .finally(() => (inflight = null));
    }
    return inflight;
  };
  return {
    async list({ fresh = false } = {}) {
      if (!cache || fresh) await refresh();
      else if (Date.now() - cachedAt > ttl) refresh().catch(() => {});
      return { ...cache, cachedAt };
    },
    warm: () => refresh().catch(() => {}),
  };
}
