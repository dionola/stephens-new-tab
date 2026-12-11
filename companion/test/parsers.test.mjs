import os from "node:os";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodeEntities, parseFilmPage, parseWatchlistPage, splitNameYear, upgradeBackdrop } from "../lib/letterboxd.mjs";
import { normalizeStatus, toWebUrl, actionScript, parseTrackPage, parseArtistPage, createSpotify } from "../lib/spotify.mjs";
import { sortReminders, addScript } from "../lib/reminders.mjs";
import { validatePatch, createState } from "../lib/state.mjs";
import { classify, lit } from "../lib/osa.mjs";
import { parseStreamLine, buildArgs } from "../lib/claude.mjs";
import { apiClient, createGarmin, summarize } from "../lib/garmin.mjs";
import { sortEvents } from "../lib/calendar.mjs";
import { cleanSnippet, filterNotes } from "../lib/notes.mjs";
import { handle } from "../mcp.mjs";

const fx = (f) => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", f), "utf8");

test("letterboxd: entities and names", () => {
  assert.equal(decodeEntities("Tom &amp; Jerry &#39;s &quot;x&quot;"), `Tom & Jerry 's "x"`);
  assert.deepEqual(splitNameYear("Dune: Part Two (2024)"), { title: "Dune: Part Two", year: 2024 });
  assert.match(upgradeBackdrop("https://a.ltrbxd.com/resized/sm/upload/x/y-1200-1200-675-675-crop.jpg?v=1"), /1920-1920-1080-1080/);
});

test("letterboxd: parses a watchlist page", () => {
  const page = parseWatchlistPage(fx("watchlist-page1.html"));
  assert.ok(page.films.length > 10);
  for (const f of page.films) {
    assert.match(f.slug, /^[a-z0-9-]+$/);
    assert.ok(f.title);
  }
  assert.ok(page.lastPage >= 1);
});

test("letterboxd: parses film details and backdrop", () => {
  const dune = parseFilmPage(fx("film-dune-part-two.html"), "dune-part-two");
  assert.equal(dune.title, "Dune: Part Two");
  assert.equal(dune.year, 2024);
  assert.ok(dune.backdrop?.startsWith("https://"));
  assert.ok(dune.directors.includes("Denis Villeneuve"));
  assert.ok(dune.runtime > 150);
  const noBackdrop = parseFilmPage(fx("film-no-backdrop.html"), "no-mean-city");
  assert.equal(noBackdrop.backdrop ?? null, null);
  assert.ok(noBackdrop.poster);
});

test("spotify: normalises status and urls", () => {
  assert.deepEqual(normalizeStatus({ running: false }, 5), { running: false, playing: false, track: null, fetchedAt: 5 });
  const s = normalizeStatus({ running: true, state: "PLAYING", positionSec: 12.5, track: { id: "spotify:track:abc", name: "Nights", artist: "Frank Ocean", durationMs: "307000" } }, 1);
  assert.equal(s.playing, true);
  assert.equal(s.track.progressMs, 12500);
  assert.equal(s.track.durationMs, 307000);
  assert.equal(s.track.url, "https://open.spotify.com/track/abc");
  assert.equal(toWebUrl("javascript:alert(1)"), null);
});

test("spotify: rejects unknown actions and bad values", () => {
  assert.throws(() => actionScript("rm -rf"));
  assert.match(actionScript("volume", 50), /50/);
});

test("reminders: sort by due, flag, priority, name", () => {
  const r = sortReminders([
    { name: "c", due: null, flagged: false, priority: 0 },
    { name: "b", due: null, flagged: true, priority: 0 },
    { name: "a", due: "2026-12-11T09:00:00Z", flagged: false, priority: 0 },
    { name: "d", due: null, flagged: false, priority: 1 },
  ]);
  assert.deepEqual(r.map((x) => x.name), ["a", "b", "d", "c"]);
});

test("osa: script injection is neutralised by lit()", () => {
  const evil = `"); Application("Finder").delete(); ("`;
  assert.equal(JSON.parse(lit(evil)), evil);
  assert.ok(addScript({ name: evil }).includes(JSON.stringify(evil)));
});

test("osa: classifies errors", () => {
  assert.equal(classify("execution error: Not authorized to send Apple events (-1743)"), "permission_denied");
  assert.equal(classify("Application isn't running (-600)"), "not_running");
  assert.equal(classify("Can't get object (-1728)"), "not_found");
  assert.equal(classify("Command timed out"), "timeout");
  assert.equal(classify("boom"), "script_error");
});

test("state: validates patches and persists", async () => {
  assert.throws(() => validatePatch([]));
  assert.throws(() => validatePatch({ evil: 1 }));
  assert.throws(() => validatePatch({ focus: { text: "x".repeat(501) } }));
  validatePatch({ focus: { text: "ok" }, message: null });
  const file = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "tbl-")), "state.json");
  const st = createState({ file, now: () => 42 });
  await st.patch({ focus: { text: "Write tests" } });
  const again = createState({ file });
  assert.equal((await again.get()).focus.text, "Write tests");
});

test("claude: parses stream-json lines", () => {
  assert.deepEqual(parseStreamLine('{"type":"system","subtype":"init","session_id":"s1"}'), [{ type: "session", sessionId: "s1" }]);
  assert.deepEqual(parseStreamLine('{"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}}'), [{ type: "text", text: "Hi" }]);
  assert.deepEqual(parseStreamLine('{"type":"stream_event","event":{"type":"content_block_start","content_block":{"type":"tool_use","name":"mcp__diurne__list_reminders"}}}'), [{ type: "tool", name: "mcp__diurne__list_reminders" }]);
  assert.deepEqual(parseStreamLine("not json"), []);
  const done = parseStreamLine('{"type":"result","is_error":false,"session_id":"s1","total_cost_usd":0.01}');
  assert.equal(done[0].type, "done");
});

test("claude: CLI args are locked down to the diurne MCP tools", () => {
  const args = buildArgs({ prompt: "hi", mcpConfigPath: "/x/mcp.json" });
  assert.ok(args.includes("--strict-mcp-config"));
  const i = args.indexOf("--tools");
  assert.equal(args[i + 1], "");
  assert.ok(args.includes("mcp__diurne"));
});

test("garmin: summarises days, streak and average", () => {
  const now = new Date("2026-12-10T12:00").getTime();
  const s = summarize([
    { date: "2026-12-10", steps: 4000, goal: 10000 },
    { date: "2026-12-08", steps: 12000, goal: 10000 },
    { date: "2026-12-09", steps: 11000, goal: 10000 },
  ], now);
  assert.equal(s.today.date, "2026-12-10");
  assert.equal(s.lastDate, "2026-12-10");
  assert.equal(s.days.length, 7);
  assert.equal(s.streak, 2);
  assert.equal(s.average, 9000);
});

test("garmin: an unsynced watch reports when it last synced", async () => {
  const now = () => new Date("2026-12-10T12:00").getTime();
  const asked = [];
  const garmin = createGarmin({
    now,
    fetchDays: async (start) => (asked.push(start), asked.length < 2 ? [] : [{ date: "2026-11-05", steps: 11, goal: 10000 }]),
  });
  const s = await garmin.steps();
  assert.equal(asked.length, 2);
  assert.equal(s.today, null);
  assert.equal(s.lastDate, "2026-11-05");
});

test("garmin: swaps the key for a token and drops empty days", async () => {
  const keyFile = path.join(os.tmpdir(), `garmin-key-${process.pid}`);
  fs.writeFileSync(keyFile, "GCDC_test\n");
  const seen = [];
  const fetch = async (url, init) => {
    seen.push(init.headers.Authorization);
    return url.endsWith("/token")
      ? new Response("a.b.c")
      : Response.json([
          { calendarDate: "2026-12-09", totalSteps: 500, stepGoal: 8000, totalDistance: 400 },
          { calendarDate: "2026-12-10", totalSteps: null, stepGoal: 8000 },
        ]);
  };
  const days = await apiClient({ keyFile, fetch })("2026-12-04", "2026-12-10");
  fs.rmSync(keyFile);
  assert.deepEqual(seen, ["ApiKey GCDC_test", "Bearer a.b.c"]);
  assert.deepEqual(days, [{ date: "2026-12-09", steps: 500, goal: 8000, distanceM: 400 }]);
  await assert.rejects(apiClient({ keyFile, fetch })("a", "b"), { code: "unavailable" });
});

test("calendar & notes helpers", () => {
  const ev = sortEvents([
    { title: "b", start: "2026-12-10T10:00:00Z", allDay: false },
    { title: "a", start: "2026-12-10T00:00:00Z", allDay: true },
  ]);
  assert.equal(ev[0].title, "a");
  assert.equal(cleanSnippet("Title", "Title\n\nbody   text"), "body text");
  const notes = [{ title: "Groceries", snippet: "eggs", folder: "Notes" }, { title: "Ideas", snippet: "tab app", folder: "Work" }];
  assert.equal(filterNotes(notes, { query: "TAB" }).length, 1);
  assert.equal(filterNotes(notes, { folder: "Work" })[0].title, "Ideas");
});

test("mcp: initialize, list and call tools", async () => {
  const init = await handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.equal(init.result.serverInfo.name, "diurne");
  const list = await handle({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  const names = list.result.tools.map((t) => t.name);
  for (const n of ["list_reminders", "now_playing", "set_focus", "garmin_steps"]) assert.ok(names.includes(n), n);
  const calls = [];
  const fake = async (m, p, b) => (calls.push([m, p, b]), { ok: true });
  const r = await handle({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "list_reminders", arguments: {} } }, fake);
  assert.equal(r.result.isError, undefined);
  assert.equal(calls[0][1].split("?")[0], "/reminders");
  const bad = await handle({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "nope" } }, fake);
  assert.ok(bad.error);
  assert.equal(await handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
});

test("letterboxd: resumes hydration interrupted by a restart", async () => {
  const { createLetterboxd } = await import("../lib/letterboxd.mjs");
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "lbx-"));
  const page = fx("watchlist-page1.html").replace(/\/watchlist\/page\/\d+\//g, "/watchlist/page/1/");
  let filmFetches = 0;
  const fetchImpl = async (url) => {
    const html = /\/watchlist\//.test(url) ? page : (filmFetches++, fx("film-dune-part-two.html"));
    return { ok: true, status: 200, text: async () => html };
  };
  // Simulate a cache written by a previous process that died mid-hydration.
  const first = createLetterboxd({ fetchImpl, cacheDir: dir, blocking: true, maxPages: 1 });
  const wl = await first.watchlist("dave");
  assert.equal(wl.pending, 0);
  const file = path.join(dir, "letterboxd-cache.json");
  await new Promise((r) => setTimeout(r, 1200)); // debounced save
  const cache = JSON.parse(fs.readFileSync(file, "utf8"));
  const slug = cache.watchlists.dave.films[0].slug;
  delete cache.films[slug];
  cache.watchlists.dave.pending = 1;
  fs.writeFileSync(file, JSON.stringify(cache));
  filmFetches = 0;
  const second = createLetterboxd({ fetchImpl, cacheDir: dir, maxPages: 1 });
  await second.watchlist("dave");
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(filmFetches >= 1, "film details were fetched again after restart");
});

test("spotify: artist picture from public pages", async () => {
  const track = `<meta property="og:image" content="https://i.scdn.co/image/album1"/><meta name="music:musician" content="https://open.spotify.com/artist/3l0CmX0FuQjFxr8SK7Vqag"/><meta name="music:musician_description" content="Clairo"/>`;
  const artist = `<meta property="og:title" content="Clairo"/><meta property="og:image" content="https://i.scdn.co/image/ab6761610000e5eb4804c4a44c85afea1a72d1bd"/>`;
  assert.deepEqual(parseTrackPage(track), { url: "https://open.spotify.com/artist/3l0CmX0FuQjFxr8SK7Vqag", name: "Clairo" });
  assert.equal(parseTrackPage(`<meta name="music:musician" content="https://evil.example/x"/>`), null);
  assert.equal(parseArtistPage(artist), "https://i.scdn.co/image/ab6761610000e5eb4804c4a44c85afea1a72d1bd");
  assert.equal(parseArtistPage(`<meta property="og:image" content="https://evil.example/a.jpg"/>`), null);

  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    return { ok: true, text: async () => (url.includes("/track/") ? track : artist) };
  };
  const s = createSpotify({ run: async () => ({}), fetchImpl });
  const r = await s.artist("spotify:track:2mWfVxEo4xZYDaz0v7hYrN");
  assert.equal(r.image, "https://i.scdn.co/image/ab6761610000e5eb4804c4a44c85afea1a72d1bd");
  assert.equal(r.name, "Clairo");
  await s.artist("2mWfVxEo4xZYDaz0v7hYrN"); // cached
  assert.deepEqual(urls, ["https://open.spotify.com/track/2mWfVxEo4xZYDaz0v7hYrN", "https://open.spotify.com/artist/3l0CmX0FuQjFxr8SK7Vqag"]);
  await assert.rejects(() => s.artist("../../etc/passwd"), /track id/);
});
