import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { toUri, isClientId, pkcePair, mapSearch, mapPlaylists, createSpotifyLibrary } from "../lib/spotifyLibrary.mjs";

test("spotify library: links to uris", () => {
  assert.equal(toUri("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc"), "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M");
  assert.equal(toUri("https://open.spotify.com/intl-de/artist/3l0CmX0FuQjFxr8SK7Vqag"), "spotify:artist:3l0CmX0FuQjFxr8SK7Vqag");
  assert.equal(toUri("spotify:track:2mWfVxEo4xZYDaz0v7hYrN"), "spotify:track:2mWfVxEo4xZYDaz0v7hYrN");
  assert.equal(toUri("spotify:track:x\"); doShellScript(\"rm"), null);
  assert.equal(toUri("https://evil.example/playlist/37i9dQZF1DXcBWIGoYBM5M"), null);
  assert.equal(isClientId("0123456789abcdef0123456789abcdef"), true);
  assert.equal(isClientId("nope"), false);
});

test("spotify library: PKCE challenge is sha256 of verifier", () => {
  const { verifier, challenge } = pkcePair();
  const expect = crypto.createHash("sha256").update(verifier).digest("base64url");
  assert.equal(challenge, expect);
  assert.match(verifier, /^[A-Za-z0-9_-]{43,128}$/);
});

test("spotify library: maps search and playlists", () => {
  const r = mapSearch({
    artists: { items: [{ uri: "spotify:artist:3l0CmX0FuQjFxr8SK7Vqag", name: "Clairo", images: [{ url: "big", width: 640 }, { url: "small", width: 160 }] }] },
    tracks: { items: [{ uri: "spotify:track:2mWfVxEo4xZYDaz0v7hYrN", name: "Bags", artists: [{ name: "Clairo" }], album: { images: [{ url: "a", width: 300 }] } }, null] },
    albums: { items: [] },
    playlists: { items: [null, { uri: "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M", name: "Mix", owner: { display_name: "Spotify" }, images: [] }] },
  });
  assert.deepEqual(r.map((x) => [x.kind, x.name, x.sub, x.image]), [
    ["artist", "Clairo", "Artist", "small"],
    ["track", "Bags", "Clairo", "a"],
    ["playlist", "Mix", "Playlist · Spotify", null],
  ]);
  assert.equal(mapPlaylists({ items: [{ uri: "bad" }, { uri: "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M", name: "x", images: null }] }).length, 1);
});

test("spotify library: sign in, refresh, search, pins persist", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tl-"));
  const file = path.join(dir, "spotify.json");
  let t = 1_000_000;
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push([url.split("?")[0], init.body ? Object.fromEntries(new URLSearchParams(init.body)) : null]);
    const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (url.endsWith("/api/token")) {
      const b = new URLSearchParams(init.body);
      if (b.get("grant_type") === "authorization_code") return json(200, { access_token: "A1", refresh_token: "R1", expires_in: 3600 });
      return json(200, { access_token: "A2", expires_in: 3600 });
    }
    if (url.includes("/v1/search")) {
      assert.match(init.headers.Authorization, /^Bearer A[12]$/);
      return json(200, { tracks: { items: [{ uri: "spotify:track:2mWfVxEo4xZYDaz0v7hYrN", name: "Bags", artists: [{ name: "Clairo" }] }] } });
    }
    if (url.includes("/oembed")) return json(200, { title: "Late night", thumbnail_url: "https://i.scdn.co/image/x" });
    return json(404, {});
  };
  const lib = createSpotifyLibrary({ file, fetchImpl, redirectUri: "http://127.0.0.1:4747/spotify/callback", now: () => t });
  assert.deepEqual(await lib.search("bags"), { connected: false, results: [] });
  assert.throws(() => lib.setClientId("bad"), /Client ID/);
  lib.setClientId("0123456789abcdef0123456789abcdef");
  const login = new URL(lib.loginUrl());
  assert.equal(login.searchParams.get("code_challenge_method"), "S256");
  assert.equal(login.searchParams.get("redirect_uri"), "http://127.0.0.1:4747/spotify/callback");
  await assert.rejects(() => lib.callback("code", "wrong-state"), /expired/);
  await lib.callback("code", login.searchParams.get("state"));
  await assert.rejects(() => lib.callback("code", login.searchParams.get("state")), /expired/); // one-time
  assert.equal(lib.account().connected, true);
  assert.equal(calls[0][1].code_verifier.length >= 43, true);

  assert.equal((await lib.search("bags")).results[0].name, "Bags");
  t += 2 * 3600_000; // token expired -> refresh
  await lib.search("bags");
  assert.equal(calls.filter(([u, b]) => u.endsWith("/api/token") && b.grant_type === "refresh_token").length, 1);

  await lib.pin("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M");
  await assert.rejects(() => lib.pin("https://example.com"), /playlist/);
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  const again = createSpotifyLibrary({ file, fetchImpl, redirectUri: "x" });
  assert.deepEqual((await again.playlists()).pins.map((p) => p.name), ["Late night"]);
  assert.equal(again.account().connected, true);
  again.disconnect();
  assert.equal(again.account().connected, false);
});
