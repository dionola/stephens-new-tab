import { lit } from "./osa.mjs";
import { toUri } from "./spotifyLibrary.mjs";

export const STATUS_SCRIPT = `(() => {
  const sp = Application("Spotify");
  if (!sp.running()) return JSON.stringify({ running: false });
  let track = null;
  try {
    const t = sp.currentTrack();
    track = {
      id: t.id(), name: t.name(), artist: t.artist(), album: t.album(),
      artworkUrl: t.artworkUrl(), durationMs: t.duration(), url: t.spotifyUrl(),
    };
  } catch (e) {}
  return JSON.stringify({
    running: true,
    state: sp.playerState(),
    positionSec: sp.playerPosition(),
    shuffling: sp.shuffling(),
    repeating: sp.repeating(),
    volume: sp.soundVolume(),
    track,
  });
})()`;

export const ACTIONS = {
  play: "sp.play()",
  pause: "sp.pause()",
  playpause: "sp.playpause()",
  next: "sp.nextTrack()",
  previous: "sp.previousTrack()",
  shuffle: "sp.shuffling = !sp.shuffling()",
  repeat: "sp.repeating = !sp.repeating()",
};

export function actionScript(action, value) {
  if (action === "seek") {
    const sec = Number(value);
    if (!Number.isFinite(sec) || sec < 0) throw new Error("Invalid seek position");
    return `(() => { const sp = Application("Spotify"); if (!sp.running()) return '{"ok":false}'; sp.playerPosition = ${lit(sec)}; return '{"ok":true}'; })()`;
  }
  if (action === "volume") {
    const vol = Math.max(0, Math.min(100, Math.round(Number(value))));
    if (!Number.isFinite(vol)) throw new Error("Invalid volume");
    return `(() => { const sp = Application("Spotify"); if (!sp.running()) return '{"ok":false}'; sp.soundVolume = ${lit(vol)}; return '{"ok":true}'; })()`;
  }
  const body = ACTIONS[action];
  if (!body) throw new Error(`Unknown action: ${action}`);
  return `(() => { const sp = Application("Spotify"); if (!sp.running()) return '{"ok":false}'; ${body}; return '{"ok":true}'; })()`;
}

/**
 * Normalise raw osascript output into the shape the UI consumes.
 * @param {any} raw
 * @param {number} now
 */
export function normalizeStatus(raw, now = Date.now()) {
  if (!raw || !raw.running) {
    return { running: false, playing: false, track: null, fetchedAt: now };
  }
  const state = String(raw.state || "").toLowerCase();
  const t = raw.track;
  const track =
    t && t.name
      ? {
          id: t.id,
          name: t.name,
          artist: t.artist,
          album: t.album,
          artworkUrl: t.artworkUrl || null,
          durationMs: Number(t.durationMs) || 0,
          progressMs: Math.round((Number(raw.positionSec) || 0) * 1000),
          url: toWebUrl(t.url || t.id),
          uri: t.url || t.id,
        }
      : null;
  return {
    running: true,
    playing: state === "playing",
    state,
    shuffling: !!raw.shuffling,
    repeating: !!raw.repeating,
    volume: raw.volume ?? null,
    track,
    fetchedAt: now,
  };
}

/** spotify:track:abc -> https://open.spotify.com/track/abc */
export function toWebUrl(uri) {
  if (!uri) return null;
  const m = /^spotify:(track|episode|album|artist|playlist):([A-Za-z0-9]+)$/.exec(uri);
  return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : null;
}

const meta = (html, attr, name) => {
  const re = new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]+)"`, "i");
  const m = re.exec(html);
  return m ? m[1].replace(/&amp;/g, "&") : null;
};

/** From a public track page: the first artist's page URL and name. */
export function parseTrackPage(html) {
  const url = meta(html, "name", "music:musician");
  return url && /^https:\/\/open\.spotify\.com\/artist\/[A-Za-z0-9]+$/.test(url)
    ? { url, name: meta(html, "name", "music:musician_description") }
    : null;
}

/** From a public artist page: Spotify's artist picture. */
export function parseArtistPage(html) {
  const image = meta(html, "property", "og:image");
  return image && /^https:\/\/i\.scdn\.co\/image\/[A-Za-z0-9]+$/.test(image) ? image : null;
}

const TRACK_ID = /^(?:spotify:track:)?([A-Za-z0-9]{10,40})$/;

export function createSpotify({ run, fetchImpl = globalThis.fetch }) {
  const artistCache = new Map(); // track id -> { name, url, image, at }
  const DAY = 86_400_000;
  let last = null;
  let lastAt = 0;
  let inflight = null;
  return {
    async status() {
      const now = Date.now();
      if (last && now - lastAt < 800) return last;
      if (!inflight) {
        inflight = run(STATUS_SCRIPT, { timeout: 5000 })
          .then((raw) => {
            last = normalizeStatus(raw);
            lastAt = Date.now();
            return last;
          })
          .finally(() => (inflight = null));
      }
      return inflight;
    },
    /** Spotify's own picture of the track's artist (public pages, no login). */
    async artist(trackUri) {
      const m = TRACK_ID.exec(String(trackUri || ""));
      if (!m) throw Object.assign(new Error("Expected a Spotify track id"), { code: "bad_request" });
      const id = m[1];
      const hit = artistCache.get(id);
      if (hit && Date.now() - hit.at < 7 * DAY) return hit;
      const get = async (url) => {
        const res = await fetchImpl(url, { headers: { Accept: "text/html" }, signal: AbortSignal.timeout(6000) });
        if (!res.ok) throw Object.assign(new Error(`Spotify ${res.status}`), { code: "upstream" });
        return res.text();
      };
      const artist = parseTrackPage(await get(`https://open.spotify.com/track/${id}`));
      const image = artist ? parseArtistPage(await get(artist.url)) : null;
      const result = { name: artist?.name ?? null, url: artist?.url ?? null, image, at: Date.now() };
      artistCache.set(id, result);
      if (artistCache.size > 500) artistCache.delete(artistCache.keys().next().value);
      return result;
    },
    /** Play a track, album, artist or playlist in the Spotify app. */
    async playUri(value) {
      const uri = toUri(value);
      if (!uri) throw Object.assign(new Error("Expected a Spotify link"), { code: "bad_request" });
      await run(`Application("Spotify").playTrack(${lit(uri)})`, { timeout: 5000 });
      lastAt = 0;
      return { ok: true, uri };
    },
    /** Open Spotify's own search for a query (no account needed). */
    async openSearch(q) {
      const query = String(q ?? "").trim().slice(0, 100);
      if (!query) throw Object.assign(new Error("Nothing to search for"), { code: "bad_request" });
      await run(
        `const sp = Application("Spotify"); sp.activate(); const app = Application.currentApplication(); app.includeStandardAdditions = true; app.openLocation(${lit(`spotify:search:${encodeURIComponent(query)}`)})`,
        { timeout: 5000 },
      );
      return { ok: true };
    },
    async control(action, value) {
      const result = await run(actionScript(action, value), { timeout: 5000 });
      lastAt = 0; // invalidate cache
      return result;
    },
  };
}
