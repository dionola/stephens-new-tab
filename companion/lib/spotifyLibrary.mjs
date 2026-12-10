// Spotify library: pinned playlists (no setup) and, optionally, a connected
// account via Spotify's official OAuth (authorisation code + PKCE, no secret).
// Tokens and pins live in one local file (mode 600) in the companion's data dir.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ACCOUNTS = "https://accounts.spotify.com";
const API = "https://api.spotify.com/v1";
const SCOPES = "playlist-read-private playlist-read-collaborative";

export const KINDS = ["track", "album", "artist", "playlist"];
const URI = /^spotify:(track|album|artist|playlist):([A-Za-z0-9]{10,40})$/;
const WEB = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|artist|playlist)\/([A-Za-z0-9]{10,40})(?:[/?#].*)?$/;

/** Accept a spotify: URI or an open.spotify.com link; return the canonical URI or null. */
export function toUri(value) {
  const s = String(value ?? "").trim();
  const m = URI.exec(s) || WEB.exec(s);
  return m ? `spotify:${m[1]}:${m[2]}` : null;
}

export const isClientId = (id) => /^[a-f0-9]{32}$/i.test(String(id ?? ""));

const b64url = (buf) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function pkcePair(random = crypto.randomBytes) {
  const verifier = b64url(random(48));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

const image = (images) => {
  if (!Array.isArray(images) || !images.length) return null;
  // smallest image that is still at least 64px, else the first
  const ok = images.filter((i) => i && i.url && (i.width ?? 300) >= 64);
  return (ok.sort((a, b) => (a.width ?? 0) - (b.width ?? 0))[0] || images[0]).url ?? null;
};

/** Flatten a Web API search response into one ranked list. */
export function mapSearch(json) {
  const out = [];
  const take = (kind, items, sub) => {
    for (const it of items ?? []) {
      if (!it || !it.uri || !URI.test(it.uri)) continue;
      out.push({ kind, uri: it.uri, name: it.name, sub: sub(it), image: image(it.images ?? it.album?.images) });
    }
  };
  const names = (a) => (a ?? []).map((x) => x.name).join(", ");
  take("artist", json?.artists?.items?.slice(0, 2), () => "Artist");
  take("track", json?.tracks?.items, (t) => names(t.artists));
  take("album", json?.albums?.items?.slice(0, 3), (a) => `Album · ${names(a.artists)}`);
  take("playlist", json?.playlists?.items?.slice(0, 3), (p) => `Playlist · ${p.owner?.display_name ?? ""}`.replace(/ · $/, ""));
  return out;
}

export function mapPlaylists(json) {
  return (json?.items ?? [])
    .filter((p) => p && p.uri && URI.test(p.uri))
    .map((p) => ({ uri: p.uri, name: p.name, image: image(p.images), sub: p.owner?.display_name ?? null }));
}

export function createSpotifyLibrary({ file, fetchImpl = globalThis.fetch, redirectUri, now = () => Date.now() }) {
  let store = { clientId: null, refreshToken: null, accessToken: null, expiresAt: 0, pins: [] };
  try {
    if (file && fs.existsSync(file)) store = { ...store, ...JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch {}
  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(store, null, 2), { mode: 0o600 });
  };
  const pending = new Map(); // state -> { verifier, at }
  const err = (message, code) => Object.assign(new Error(message), { code });

  async function tokenRequest(params) {
    const res = await fetchImpl(`${ACCOUNTS}/api/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: store.clientId, ...params }).toString(),
      signal: AbortSignal.timeout(8000),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw err(`Spotify sign-in failed: ${json.error_description || json.error || res.status}`, "upstream");
    store.accessToken = json.access_token;
    store.expiresAt = now() + (json.expires_in ?? 3600) * 1000 - 60_000;
    if (json.refresh_token) store.refreshToken = json.refresh_token;
    save();
  }

  async function api(pathAndQuery) {
    if (!store.clientId || !store.refreshToken) throw err("Spotify account not connected", "not_connected");
    if (!store.accessToken || now() >= store.expiresAt) {
      try {
        await tokenRequest({ grant_type: "refresh_token", refresh_token: store.refreshToken });
      } catch (e) {
        // A revoked or expired refresh token means signing in again.
        store.refreshToken = null;
        save();
        throw e;
      }
    }
    const res = await fetchImpl(`${API}${pathAndQuery}`, {
      headers: { Authorization: `Bearer ${store.accessToken}` },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 401) store.expiresAt = 0;
    if (!res.ok) throw err(`Spotify ${res.status}`, "upstream");
    return res.json();
  }

  async function oembed(uri) {
    const [, kind, id] = URI.exec(uri);
    try {
      const res = await fetchImpl(`https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/${kind}/${id}`)}`, {
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) return null;
      const j = await res.json();
      return { name: j.title ?? null, image: j.thumbnail_url ?? null };
    } catch {
      return null;
    }
  }

  return {
    account() {
      return {
        configured: !!store.clientId,
        connected: !!(store.clientId && store.refreshToken),
        redirectUri,
        clientId: store.clientId,
      };
    },
    setClientId(id) {
      if (id !== null && !isClientId(id)) throw err("That doesn't look like a Spotify Client ID (32 letters and numbers)", "bad_request");
      if (id !== store.clientId) Object.assign(store, { clientId: id, refreshToken: null, accessToken: null, expiresAt: 0 });
      save();
      return this.account();
    },
    disconnect() {
      Object.assign(store, { refreshToken: null, accessToken: null, expiresAt: 0 });
      save();
      return this.account();
    },
    loginUrl() {
      if (!store.clientId) throw err("Add your Spotify Client ID first", "bad_request");
      for (const [s, v] of pending) if (now() - v.at > 10 * 60_000) pending.delete(s);
      const { verifier, challenge } = pkcePair();
      const state = b64url(crypto.randomBytes(18));
      pending.set(state, { verifier, at: now() });
      const q = new URLSearchParams({
        client_id: store.clientId,
        response_type: "code",
        redirect_uri: redirectUri,
        code_challenge_method: "S256",
        code_challenge: challenge,
        scope: SCOPES,
        state,
      });
      return `${ACCOUNTS}/authorize?${q}`;
    },
    async callback(code, state) {
      const p = pending.get(String(state ?? ""));
      pending.delete(String(state ?? ""));
      if (!p || !code) throw err("This sign-in link has expired. Start again from the new tab's settings.", "bad_request");
      await tokenRequest({ grant_type: "authorization_code", code: String(code), redirect_uri: redirectUri, code_verifier: p.verifier });
      return this.account();
    },
    async search(q) {
      q = String(q ?? "").trim().slice(0, 100);
      if (!q) return { connected: this.account().connected, results: [] };
      if (!this.account().connected) return { connected: false, results: [] };
      const json = await api(`/search?${new URLSearchParams({ q, type: "track,artist,album,playlist", limit: "5" })}`);
      return { connected: true, results: mapSearch(json) };
    },
    async playlists() {
      let mine = [];
      let error = null;
      if (this.account().connected) {
        try {
          mine = mapPlaylists(await api("/me/playlists?limit=50"));
        } catch (e) {
          error = e.message;
        }
      }
      return { connected: this.account().connected, pins: store.pins, mine, error };
    },
    async pin(value) {
      const uri = toUri(value);
      if (!uri) throw err("Paste a Spotify playlist, album or artist link", "bad_request");
      if (!store.pins.some((p) => p.uri === uri)) {
        const meta = (await oembed(uri)) ?? {};
        store.pins.push({ uri, name: meta.name ?? uri.split(":")[1], image: meta.image ?? null });
        save();
      }
      return store.pins;
    },
    unpin(uri) {
      store.pins = store.pins.filter((p) => p.uri !== uri);
      save();
      return store.pins;
    },
  };
}
