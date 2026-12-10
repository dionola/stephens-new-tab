/**
 * Live demo for the website (built with `npm run build:demo`).
 *
 * Diurne Tab normally talks to Diurne Companion on the visitor's Mac. In the demo,
 * the same companion route table and sample data run inside the page instead:
 * requests to DEMO_ORIGIN are answered by an in-browser router, so the song, the
 * calendar, reminders, notes, the film watchlist and Claude's replies all work
 * without installing anything.
 */
import { createRouter } from "../../companion/lib/router.mjs";
import { createMockProviders, mockAsset } from "../../companion/lib/mockCore.mjs";
import { dbStorage, db } from "../db/state";
import { DB } from "../lib";
import { RECIPES } from "../plus/scenes";
import { applyRecipe } from "../plus/sceneActions";

const DEMO_ORIGIN = "https://companion.demo.invalid";
const SEEDED_KEY = "diurne.demoSeeded";

const tmdb = (path: string) => `https://image.tmdb.org/t/p/original/${path}.jpg`;
const art = (path: string) => `https://is1-ssl.mzstatic.com/image/thumb/${path}/600x600bb.jpg`;

/** The watchlist: backdrops from TMDB. */
const FILMS = [
  {
    slug: "yi-yi",
    title: "Yi Yi",
    year: 2000,
    link: "https://letterboxd.com/film/yi-yi/",
    backdrop: tmdb("tAwgmXKnQ6WVczwcIq5LKFr0LDb"),
    poster: null,
    directors: ["Edward Yang"],
    synopsis: "Each member of a family in Taipei asks hard questions about life's meaning as they live through everyday quandaries.",
    tagline: null,
    runtime: 174,
    rating: null,
    genres: ["Drama"],
  },
  {
    slug: "the-lobster",
    title: "The Lobster",
    year: 2015,
    link: "https://letterboxd.com/film/the-lobster/",
    backdrop: tmdb("s48CvFbWoWHhSPgz2wW9Rffw04q"),
    poster: null,
    directors: ["Yorgos Lanthimos"],
    synopsis: "Single people are taken to The Hotel, where they must find a partner in forty-five days or be turned into an animal.",
    tagline: null,
    runtime: 119,
    rating: null,
    genres: ["Comedy", "Drama", "Romance"],
  },
  {
    slug: "magnolia",
    title: "Magnolia",
    year: 1999,
    link: "https://letterboxd.com/film/magnolia/",
    backdrop: tmdb("mFfyE5DPFDqoes4HIcElHc2a15y"),
    poster: null,
    directors: ["Paul Thomas Anderson"],
    synopsis: "On one random day in the San Fernando Valley, a dozen lives cross in search of happiness, forgiveness and meaning.",
    tagline: null,
    runtime: 189,
    rating: null,
    genres: ["Drama"],
  },
  {
    slug: "witness-for-the-prosecution",
    title: "Witness for the Prosecution",
    year: 1957,
    link: "https://letterboxd.com/film/witness-for-the-prosecution/",
    backdrop: tmdb("evUB9YKE5IPPtQOchcEF6hS90BO"),
    poster: null,
    directors: ["Billy Wilder"],
    synopsis: "An ailing barrister returns to the courtroom to defend a man on trial for murder, in the most unusual case of his career.",
    tagline: null,
    runtime: 116,
    rating: null,
    genres: ["Drama", "Mystery", "Crime"],
  },
];

/** What's "playing": skip and search work across these. Artwork from Apple Music. */
const TRACKS = [
  { id: "spotify:track:demo1", name: "Sofia", artist: "Clairo", album: "Immunity", durationMs: 188387, artworkUrl: art("Music221/v4/f2/47/06/f24706bc-a90c-f730-bd8a-586ddde8af3e/829299184631.jpg") },
  { id: "spotify:track:demo2", name: "505", artist: "Arctic Monkeys", album: "Favourite Worst Nightmare", durationMs: 253587, artworkUrl: art("Music124/v4/82/90/14/829014ad-a301-62ab-bee6-f4cca4457411/mzi.hozudery.jpg") },
  { id: "spotify:track:demo3", name: "Peg", artist: "Steely Dan", album: "Aja", durationMs: 237066, artworkUrl: art("Music126/v4/c2/3c/54/c23c5414-20d1-7aea-f0f5-187974c58d65/23UMGIM79990.rgb.jpg") },
  { id: "spotify:track:demo4", name: "757", artist: "100 gecs", album: "10,000 gecs", durationMs: 126427, artworkUrl: art("Music126/v4/7b/16/c9/7b16c9c2-a738-66c6-0476-65f020d5dc24/075679708069.jpg") },
  { id: "spotify:track:demo5", name: "gold", artist: "2hollis", album: "gold", durationMs: 126989, artworkUrl: art("Music221/v4/ed/e4/c9/ede4c9b7-e73f-9b44-35ca-47746e64ffdc/24UM1IM02430.rgb.jpg") },
];

const dataUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export function installDemo() {
  const providers = createMockProviders({
    base: DEMO_ORIGIN,
    films: FILMS,
    tracks: TRACKS,
    assetUrl: (kind: string, id: string) => dataUri(mockAsset(kind, id)),
  });
  // Only the films above; drop the generated placeholder.
  const watchlist = providers.letterboxd.watchlist;
  providers.letterboxd.watchlist = async (user: string) => {
    const out = await watchlist(user);
    return { ...out, films: out.films.filter((f: { slug: string }) => f.slug !== "mock-film") };
  };
  const dispatch = createRouter(providers);

  try {
    localStorage.setItem("diurne.companionUrl", DEMO_ORIGIN);
  } catch {}

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!href.startsWith(DEMO_ORIGIN)) return realFetch(input, init);

    const url = new URL(href);
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const raw = typeof init?.body === "string" ? init.body : "";
    // Feel like a local server, not an instant stub.
    await new Promise((r) => setTimeout(r, 40));
    const out = await dispatch({
      method,
      url,
      body: async () => (raw ? JSON.parse(raw) : {}),
      signal: init?.signal ?? undefined,
    });
    if (out.stream) {
      const events = out.stream as AsyncIterable<unknown>;
      const enc = new TextEncoder();
      const body = new ReadableStream({
        async start(controller) {
          for await (const ev of events) controller.enqueue(enc.encode(JSON.stringify(ev) + "\n"));
          controller.close();
        },
      });
      return new Response(body, { status: 200, headers: { "Content-Type": "application/x-ndjson" } });
    }
    return new Response(JSON.stringify(out.json), {
      status: out.status,
      headers: { "Content-Type": "application/json" },
    });
  };

  // First visit: open on the Listening scene, and know a Letterboxd user for Cinema.
  dbStorage.then(() => {
    try {
      if (localStorage.getItem(SEEDED_KEY)) return;
      localStorage.setItem(SEEDED_KEY, "1");
    } catch {
      return;
    }
    DB.put(db, "data/demo-letterboxd" as any, {
      username: "demo",
      interval: 0,
      requireBackdrop: true,
      info: "minimal",
      kenBurns: false,
      maxRuntime: 0,
      paused: false,
    } as any);
    const listening = RECIPES.find((r) => r.key === "listening");
    if (listening) applyRecipe(listening);
  });

  // Let the landing page drive the demo ("try Cinema", "open settings"…).
  window.addEventListener("message", (e) => {
    const msg = e.data as { diurne?: string; scene?: string } | null;
    if (!msg || typeof msg !== "object" || !msg.diurne) return;
    if (msg.diurne === "scene") {
      const r = RECIPES.find((x) => x.key === msg.scene);
      if (r) applyRecipe(r);
    }
  });
}
