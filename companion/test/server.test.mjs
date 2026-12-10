import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer, isAllowedOrigin } from "../lib/server.mjs";
import { createSpotify } from "../lib/spotify.mjs";
import { createReminders } from "../lib/reminders.mjs";
import { createMockProviders } from "../lib/mock.mjs";

let server;
let base;
const H = { "X-Tabliss": "1" };
const ranScripts = [];

before(async () => {
  const mock = createMockProviders({ port: 0 });
  // Real Spotify + Reminders providers driven by a fake osascript runner.
  const fakeRun = async (script) => {
    ranScripts.push(script);
    if (script.includes("Application(\"Spotify\")") && script.includes("playerState")) {
      return { running: true, state: "playing", positionSec: 3, track: { id: "spotify:track:x", name: "Song", artist: "Band", durationMs: 1000 } };
    }
    if (script.includes("Application(\"Reminders\")") && script.includes("lists()")) {
      return { lists: [{ name: "Inbox", colour: "#f00", reminders: [{ id: "r1", name: "Buy milk", due: null, priority: 0, flagged: false }] }] };
    }
    return { ok: true };
  };
  server = createServer({ ...mock, spotify: createSpotify({ run: fakeRun }), reminders: createReminders({ run: fakeRun }) });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test("origin allow-list", () => {
  assert.ok(isAllowedOrigin("moz-extension://abcd-1234"));
  assert.ok(isAllowedOrigin("http://localhost:8090"));
  assert.ok(!isAllowedOrigin("https://evil.example"));
  assert.ok(!isAllowedOrigin("null"));
  assert.ok(!isAllowedOrigin("http://localhost.evil.com"));
});

test("health needs no header", async () => {
  const r = await fetch(`${base}/health`);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
});

test("rejects requests without X-Tabliss", async () => {
  const r = await fetch(`${base}/reminders`);
  assert.equal(r.status, 403);
});

test("rejects foreign origins and hosts (DNS rebinding)", async () => {
  assert.equal((await fetch(`${base}/reminders`, { headers: { ...H, Origin: "https://evil.example" } })).status, 403);
  const http = await import("node:http");
  const status = await new Promise((resolve) =>
    http.get(`${base}/health`, { headers: { Host: "attacker.com" } }, (res) => resolve(res.statusCode)),
  );
  assert.equal(status, 403);
});

test("CORS preflight for the extension", async () => {
  const r = await fetch(`${base}/reminders`, { method: "OPTIONS", headers: { Origin: "moz-extension://abc" } });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("access-control-allow-origin"), "moz-extension://abc");
  assert.match(r.headers.get("access-control-allow-headers"), /X-Tabliss/);
});

test("spotify status through a fake osascript", async () => {
  const s = await (await fetch(`${base}/spotify`, { headers: H })).json();
  assert.equal(s.playing, true);
  assert.equal(s.track.name, "Song");
});

test("spotify control rejects unknown actions", async () => {
  const r = await fetch(`${base}/spotify/explode`, { method: "POST", headers: H });
  assert.equal(r.status, 404);
});

test("reminders list and complete", async () => {
  const list = await (await fetch(`${base}/reminders`, { headers: H })).json();
  const items = list.lists?.[0]?.reminders ?? list.reminders ?? list.items;
  assert.ok(JSON.stringify(list).includes("Buy milk"));
  assert.ok(items);
  const bad = await fetch(`${base}/reminders/complete`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: "{}" });
  assert.equal(bad.status, 400, await bad.text());
  const ok = await fetch(`${base}/reminders/complete`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ id: "r1" }) });
  assert.equal(ok.status, 200);
});

test("invalid JSON is a 400", async () => {
  const r = await fetch(`${base}/reminders`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: "{nope" });
  assert.equal(r.status, 400);
});

test("state: patch validates and round-trips", async () => {
  const bad = await fetch(`${base}/state`, { method: "PATCH", headers: H, body: JSON.stringify({ evil: true }) });
  assert.equal(bad.status, 400, await bad.text());
  const ok = await fetch(`${base}/state`, { method: "PATCH", headers: H, body: JSON.stringify({ message: { text: "Hello from Claude" } }) });
  assert.equal(ok.status, 200);
  const st = await (await fetch(`${base}/state`, { headers: H })).json();
  assert.equal(st.message.text, "Hello from Claude");
});

test("summary aggregates providers", async () => {
  const s = await (await fetch(`${base}/summary`, { headers: H })).json();
  assert.ok("spotify" in s && "reminders" in s && "calendar" in s && "steps" in s);
});

test("garmin steps (mock)", async () => {
  const s = await (await fetch(`${base}/garmin/steps`, { headers: H })).json();
  assert.equal(s.days.length, 7);
  assert.equal(s.goal, 10000);
});

test("claude chat streams NDJSON", async () => {
  const r = await fetch(`${base}/claude/chat`, { method: "POST", headers: H, body: JSON.stringify({ prompt: "hi" }) });
  assert.equal(r.headers.get("content-type"), "application/x-ndjson");
  const lines = (await r.text()).trim().split("\n").map((l) => JSON.parse(l));
  assert.ok(lines.some((l) => l.type === "text"));
  assert.equal(lines.at(-1).type, "done");
});

test("unknown routes 404", async () => {
  assert.equal((await fetch(`${base}/nope`, { headers: H })).status, 404);
});

test("spotify library routes: header required except the sign-in round trip", async () => {
  assert.equal((await fetch(`${base}/spotify/search?q=ivy`)).status, 403);
  assert.equal((await fetch(`${base}/spotify/playlists`)).status, 403);
  const login = await fetch(`${base}/spotify/login`, { redirect: "manual" });
  assert.equal(login.status, 302);
  assert.match(login.headers.get("location"), /^https:\/\/accounts\.spotify\.com\//);
  const cb = await fetch(`${base}/spotify/callback?error=access_denied%3Cscript%3E`);
  const html = await cb.text();
  assert.match(html, /not connected/);
  assert.ok(!html.includes("<script>"), "error text is escaped");
  const s = await (await fetch(`${base}/spotify/search?q=ivy`, { headers: H })).json();
  assert.equal(s.results[0].name, "Ivy");
});

test("spotify play-uri validates and runs playTrack", async () => {
  const bad = await fetch(`${base}/spotify/play-uri`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ uri: 'x"); evil("' }) });
  assert.equal(bad.status, 400, await bad.text());
  const ok = await fetch(`${base}/spotify/play-uri`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ uri: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M" }) });
  assert.equal(ok.status, 200);
  assert.ok(ranScripts.some((s) => s === 'Application("Spotify").playTrack("spotify:playlist:37i9dQZF1DXcBWIGoYBM5M")'));
  await fetch(`${base}/spotify/open-search`, { method: "POST", headers: H, body: JSON.stringify({ q: 'clairo "bags"' }) });
  assert.ok(ranScripts.some((s) => s.includes('openLocation("spotify:search:clairo%20%22bags%22")')));
});
