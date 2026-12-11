// Deterministic sample data: used by `--mock`, the e2e tests, screenshots and the
// live demo on the website. No Node imports, so it also runs in the browser.
import { sortReminders } from "./common.mjs";

const day = 86400000;
const iso = (offset, hour = 9) => {
  const d = new Date(Date.now() + offset * day);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

/** Deterministic in-memory providers for e2e tests, demos and screenshots. */
export function createMockProviders({ base = "", films: extraFilms = [], tracks: customTracks, assetUrl = (kind, id) => `${base}/mock/${kind}/${id}.svg`, port = 4848 } = {}) {
  let playing = true;
  let trackIdx = 0;
  let startedAt = Date.now() - 62_000;
  const tracks = customTracks ?? [
    { id: "spotify:track:mock1", name: "Nights", artist: "Frank Ocean", album: "Blonde", durationMs: 307000, art: "a" },
    { id: "spotify:track:mock2", name: "Pink + White", artist: "Frank Ocean", album: "Blonde", durationMs: 184000, art: "b" },
    { id: "spotify:track:mock3", name: "Ivy", artist: "Frank Ocean", album: "Blonde", durationMs: 249000, art: "c" },
  ];
  const MOCK_URIS = tracks.map((_, i) => `spotify:track:mocktrack0000${i + 1}`);

  let reminders = [
    { id: "r1", name: "Book dentist appointment", list: "Personal", due: iso(-1), priority: 1, flagged: true, notes: null },
    { id: "r2", name: "Send invoice to Acme", list: "Work", due: iso(0, 17), priority: 0, flagged: false, notes: "Net 30" },
    { id: "r3", name: "Pick up dry cleaning", list: "Personal", due: iso(1), priority: 0, flagged: false, notes: null },
    { id: "r4", name: "Review Q4 roadmap", list: "Work", due: null, priority: 5, flagged: false, notes: null },
    { id: "r5", name: "Call mum", list: "Personal", due: null, priority: 0, flagged: false, notes: null },
  ];
  const lists = [
    { id: "l1", name: "Personal", colour: "#ff9500" },
    { id: "l2", name: "Work", colour: "#007aff" },
  ];

  const notes = [
    { id: "n1", title: "Weekend plans", folder: "Notes", account: "iCloud", modified: iso(0, 8), snippet: "Saturday: farmers market, climbing gym at 2\nSunday: finish the Dune books, meal prep" },
    { id: "n2", title: "Gift ideas", folder: "Personal", account: "iCloud", modified: iso(-1), snippet: "Mum — pottery class voucher\nSam — Criterion box set\nAlex — new running shoes" },
    { id: "n3", title: "Japanese study log", folder: "Study", account: "iCloud", modified: iso(-2), snippet: "N5 kanji: 42/80 learned\nGrammar: て-form review, ～たい" },
    { id: "n4", title: "Reading list", folder: "Notes", account: "iCloud", modified: iso(-5), snippet: "Piranesi, Klara and the Sun, The Dispossessed" },
  ];

  const films = [
    ...extraFilms,
    { slug: "mock-film", title: "Past Lives", year: 2023, link: "https://letterboxd.com/film/past-lives/", backdrop: assetUrl("backdrop", "1"), poster: assetUrl("poster", "1"), directors: ["Celine Song"], synopsis: "Nora and Hae Sung, two deeply connected childhood friends, are wrested apart after Nora's family emigrates from South Korea.", tagline: null, runtime: 106, rating: 4.18, genres: ["Drama", "Romance"] },
  ];

  let state = {};
  const status = () => {
    const t = tracks[trackIdx];
    const progress = playing ? (Date.now() - startedAt) % t.durationMs : 62_000;
    return {
      running: true,
      playing,
      state: playing ? "playing" : "paused",
      shuffling: false,
      repeating: false,
      volume: 70,
      track: {
        id: t.id, name: t.name, artist: t.artist, album: t.album,
        artworkUrl: t.artworkUrl ?? assetUrl("artwork", t.art),
        durationMs: t.durationMs, progressMs: progress,
        url: "https://open.spotify.com/", uri: t.id,
      },
      fetchedAt: Date.now(),
    };
  };

  return {
    mock: true,
    network: { id: async () => ({ id: "0123456789abcdef" }) },
    spotify: {
      artist: async () => ({ name: tracks[trackIdx].artist, url: null, image: null, at: Date.now() }),
      async playUri(uri) {
        const i = MOCK_URIS.indexOf(uri);
        trackIdx = i >= 0 ? i : 0;
        startedAt = Date.now();
        playing = true;
        return { ok: true, uri };
      },
      async openSearch() {
        return { ok: true };
      },
      status: async () => status(),
      async control(action) {
        if (action === "playpause") playing = !playing;
        if (action === "play") playing = true;
        if (action === "pause") playing = false;
        if (action === "next") { trackIdx = (trackIdx + 1) % tracks.length; startedAt = Date.now(); }
        if (action === "previous") { trackIdx = (trackIdx + tracks.length - 1) % tracks.length; startedAt = Date.now(); }
        return { ok: true };
      },
    },
    spotifyLibrary: (() => {
      const pins = [{ uri: "spotify:playlist:mockpinnedlist01", name: "Late night drives", image: null }];
      return {
        account: () => ({ configured: true, connected: true, redirectUri: `http://127.0.0.1:${port}/spotify/callback`, clientId: "0".repeat(32) }),
        setClientId() { return this.account(); },
        disconnect() { return this.account(); },
        loginUrl: () => "https://accounts.spotify.com/authorize",
        callback: async () => ({}),
        async search(q) {
          const n = String(q || "").toLowerCase();
          const all = tracks.map((t, i) => ({ kind: "track", uri: MOCK_URIS[i], name: t.name, sub: t.artist, image: t.artworkUrl ?? null }));
          // Match on any word of the artist ("frank" finds Frank Ocean) or the song.
          const hit = (s) => n && s.toLowerCase().split(/\s+/).some((w) => w.startsWith(n) || n.split(/\s+/).includes(w));
          const artists = [...new Set(tracks.map((t) => t.artist))].filter(hit);
          const results = [
            ...artists.map((a) => ({ kind: "artist", uri: `spotify:artist:mock${a.replace(/\W/g, "").toLowerCase()}`, name: a, sub: "Artist", image: null })),
            ...all.filter((r) => artists.includes(r.sub) || r.name.toLowerCase().includes(n)),
          ];
          return { connected: true, results };
        },
        async playlists() {
          return { connected: true, pins, mine: [{ uri: "spotify:playlist:mockmyplaylist01", name: "Sunday morning", image: null, sub: "you" }], error: null };
        },
        async pin(url) { pins.push({ uri: String(url), name: "Pinned", image: null }); return pins; },
        unpin(uri) { return pins.filter((p) => p.uri !== uri); },
      };
    })(),
    reminders: {
      list: async () => ({ lists, items: sortReminders(reminders), cachedAt: Date.now() }),
      async complete(id) { reminders = reminders.filter((r) => r.id !== id); return { ok: true }; },
      async add({ name, list = "Personal", due = null }) {
        const id = `r${Date.now()}`;
        reminders.push({ id, name, list, due, priority: 0, flagged: false, notes: null });
        return { ok: true, id, list };
      },
    },
    notes: {
      list: async ({ query, limit } = {}) => {
        let out = notes;
        if (query) out = out.filter((n) => (n.title + n.snippet).toLowerCase().includes(query.toLowerCase()));
        return { notes: limit ? out.slice(0, limit) : out, folders: [{ name: "Notes", count: 2 }, { name: "Personal", count: 1 }, { name: "Study", count: 1 }], total: notes.length, cachedAt: Date.now() };
      },
      read: async (id) => {
        const n = notes.find((x) => x.id === id);
        if (!n) throw Object.assign(new Error("Note not found"), { code: "not_found" });
        return { ...n, body: `${n.title}\n${n.snippet}` };
      },
      open: async () => ({ ok: true }),
      async create({ title, body = "" }) {
        const id = `n${Date.now()}`;
        notes.unshift({ id, title, folder: "Notes", account: "iCloud", modified: new Date().toISOString(), snippet: body });
        return { ok: true, id, folder: "Notes" };
      },
    },
    calendar: {
      list: async () => ({
        events: [
          { id: "e0", title: "Mum's birthday", calendar: "Family", start: iso(0, 0), end: iso(1, 0), allDay: true },
          { id: "e1", title: "Standup", calendar: "Work", start: iso(0, 9), end: iso(0, 9.25), allDay: false, location: "Zoom" },
          { id: "e2", title: "Lunch with Sam", calendar: "Personal", start: iso(0, 12), end: iso(0, 13), allDay: false, location: "Café Lune" },
          { id: "e3", title: "Japanese class", calendar: "Personal", start: iso(0, 18), end: iso(0, 19), allDay: false },
          { id: "e4", title: "Dentist", calendar: "Personal", start: iso(1, 10), end: iso(1, 11), allDay: false },
        ],
        cachedAt: Date.now(),
      }),
    },
    letterboxd: {
      watchlist: async (user) => ({ user, films, fetchedAt: Date.now(), isPrivate: false }),
    },
    state: {
      get: async () => ({ ...state }),
      async patch(patch) {
        const ts = Date.now();
        for (const [k, v] of Object.entries(patch)) state[k] = v === null ? null : { ...v, updatedAt: ts };
        return { ...state };
      },
    },
    claude: {
      async *chat({ prompt }) {
        yield { type: "session", sessionId: "mock-session" };
        const reply = /remind/i.test(prompt)
          ? "You have **5 open reminders**. The most urgent is *Book dentist appointment* — it was due yesterday."
          : `Here's a quick thought on “${prompt}”: break it into one small step you can finish in 25 minutes, then start a Pomodoro.`;
        for (const word of reply.split(/(?<= )/)) {
          await new Promise((r) => setTimeout(r, 15));
          yield { type: "text", text: word };
        }
        yield { type: "done", sessionId: "mock-session", costUsd: 0 };
      },
    },
    garmin: {
      steps: async () => {
        const days = [6, 5, 4, 3, 2, 1, 0].map((ago, i) => ({
          date: new Date(Date.now() - ago * day).toLocaleDateString("en-CA"),
          steps: [11240, 8420, 12910, 10350, 6120, 13400, 7480][i],
          goal: 10000,
          distanceM: 0,
        }));
        return { days, today: days[6], goal: 10000, streak: 1, average: 9989, lastDate: days[6].date, cachedAt: Date.now() };
      },
    },
    anki: async (action) => {
      if (action === "deckNames") return ["Default", "Japanese::Vocab"];
      if (action === "findCards") return [101, 102];
      if (action === "cardsInfo") return [
        { cardId: 101, deckName: "Japanese::Vocab", question: "食べる", answer: "食べる<hr id=answer>to eat (たべる)", fields: {} },
        { cardId: 102, deckName: "Japanese::Vocab", question: "飲む", answer: "飲む<hr id=answer>to drink (のむ)", fields: {} },
      ];
      if (action === "answerCards") return [true];
      return null;
    },
  };
}

const HUES = { a: [24, 330], b: [200, 280], c: [150, 60], 1: [210, 20] };

/** Generated SVG artwork so mock mode needs no network. */
export function mockAsset(kind, id) {
  const [h1, h2] = HUES[id] || [260, 180];
  const [w, h] = kind === "backdrop" ? [1920, 1080] : kind === "poster" ? [600, 900] : [640, 640];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="hsl(${h1},70%,55%)"/><stop offset="1" stop-color="hsl(${h2},60%,25%)"/></linearGradient>
<radialGradient id="r" cx="0.7" cy="0.3" r="0.6"><stop offset="0" stop-color="rgba(255,255,255,0.35)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></radialGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#r)"/>
<circle cx="${w * 0.3}" cy="${h * 0.65}" r="${Math.min(w, h) * 0.22}" fill="rgba(0,0,0,0.18)"/></svg>`;
}
