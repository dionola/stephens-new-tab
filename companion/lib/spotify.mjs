import { lit } from "./osa.mjs";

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

export function createSpotify({ run }) {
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
    async control(action, value) {
      const result = await run(actionScript(action, value), { timeout: 5000 });
      lastAt = 0; // invalidate cache
      return result;
    },
  };
}
