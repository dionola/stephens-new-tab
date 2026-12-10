// The companion's routes, with no Node imports, so one route table serves both the
// local HTTP server (server.mjs) and the in-browser demo on the website (src/demo).
import { validatePatch } from "./common.mjs";

export const VERSION = "1.0.0";

export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function statusFor(err) {
  if (err instanceof HttpError) return err.status;
  switch (err.code) {
    case "bad_request":
      return 400;
    case "permission_denied":
      return 403;
    case "not_found":
      return 404;
    case "not_running":
    case "unavailable":
      return 503;
    case "timeout":
      return 504;
    default:
      return 500;
  }
}

/** Build a dashboard summary used by MCP tools and as Claude context. */
export async function buildSummary(p) {
  const settle = async (fn) => {
    try {
      return await fn();
    } catch (e) {
      return { error: e.message };
    }
  };
  const [spotify, reminders, calendar, state, steps] = await Promise.all([
    settle(() => p.spotify.status()),
    settle(() => p.reminders.list()),
    settle(() => p.calendar.list()),
    settle(() => p.state.get()),
    p.garmin ? settle(() => p.garmin.steps()) : Promise.resolve(null),
  ]);
  return { now: new Date().toISOString(), spotify, reminders, calendar, state, steps };
}

export function summaryToText(s) {
  const lines = [`Now: ${new Date(s.now).toString()}`];
  if (s.state?.focus?.text) lines.push(`Today's focus: ${s.state.focus.text}${s.state.focus.done ? " (done)" : ""}`);
  if (s.spotify?.track) {
    lines.push(`Spotify (${s.spotify.playing ? "playing" : "paused"}): ${s.spotify.track.name} — ${s.spotify.track.artist}`);
  }
  if (Array.isArray(s.reminders?.items)) {
    lines.push(`Open reminders (${s.reminders.items.length}):`);
    for (const r of s.reminders.items.slice(0, 15)) {
      lines.push(`- ${r.name} [${r.list}]${r.due ? ` due ${r.due}` : ""}`);
    }
  }
  if (Array.isArray(s.calendar?.events) && s.calendar.events.length) {
    lines.push("Calendar:");
    for (const e of s.calendar.events.slice(0, 10)) {
      lines.push(`- ${e.title} ${e.allDay ? "(all day)" : e.start}`);
    }
  }
  if (s.steps?.today) lines.push(`Steps today (Garmin): ${s.steps.today.steps} of ${s.steps.goal}`);
  return lines.join("\n");
}

/**
 * @param {object} p providers: spotify, reminders, notes, calendar, letterboxd, claude, state, anki
 * @returns {(req: {method: string, url: URL, body: () => Promise<any>}) =>
 *   Promise<{status: number, json?: any, stream?: AsyncIterable<any>, found: boolean}>}
 *   `stream` is set for /claude/chat (NDJSON events).
 */
export function createRouter(p) {
  const routes = [];
  const route = (method, pattern, handler) => routes.push({ method, pattern, handler });

  route("GET", "/health", async () => ({ ok: true, version: VERSION, mock: !!p.mock }));
  route("GET", "/summary", async () => buildSummary(p));
  if (p.network) route("GET", "/network", () => p.network.id());

  // Spotify
  route("GET", "/spotify", () => p.spotify.status());
  route("POST", "/spotify/play-uri", async (ctx) => p.spotify.playUri((await ctx.body()).uri));
  route("POST", "/spotify/open-search", async (ctx) => p.spotify.openSearch((await ctx.body()).q));
  if (p.spotifyLibrary) {
    const lib = p.spotifyLibrary;
    route("GET", "/spotify/account", () => lib.account());
    route("POST", "/spotify/account", async (ctx) => lib.setClientId((await ctx.body()).clientId ?? null));
    route("POST", "/spotify/account/disconnect", () => lib.disconnect());
    route("GET", "/spotify/search", (ctx) => lib.search(ctx.url.searchParams.get("q")));
    route("GET", "/spotify/playlists", () => lib.playlists());
    route("POST", "/spotify/pins", async (ctx) => lib.pin((await ctx.body()).url));
    route("POST", "/spotify/pins/remove", async (ctx) => lib.unpin((await ctx.body()).uri));
  }
  route("GET", "/spotify/artist", (ctx) => p.spotify.artist(ctx.url.searchParams.get("track")));
  route("POST", /^\/spotify\/(play|pause|playpause|next|previous|shuffle|repeat|seek|volume)$/, async (ctx) => {
    const body = await ctx.body();
    await p.spotify.control(ctx.match[1], body.value);
    return p.spotify.status();
  });

  // Reminders
  route("GET", "/reminders", (ctx) => p.reminders.list({ fresh: ctx.url.searchParams.has("fresh") }));
  route("POST", "/reminders", async (ctx) => p.reminders.add(await ctx.body()));
  route("POST", "/reminders/complete", async (ctx) => {
    const { id, completed = true } = await ctx.body();
    if (!id) throw new HttpError(400, "id is required", "bad_request");
    return p.reminders.complete(id, completed);
  });

  // Notes
  route("GET", "/notes", (ctx) => {
    const q = ctx.url.searchParams;
    return p.notes.list({
      fresh: q.has("fresh"),
      query: q.get("query") || undefined,
      folder: q.get("folder") || undefined,
      limit: Number(q.get("limit")) || undefined,
    });
  });
  route("GET", "/notes/read", (ctx) => {
    const id = ctx.url.searchParams.get("id");
    if (!id) throw new HttpError(400, "id is required", "bad_request");
    return p.notes.read(id);
  });
  route("POST", "/notes/open", async (ctx) => {
    const { id } = await ctx.body();
    if (!id) throw new HttpError(400, "id is required", "bad_request");
    return p.notes.open(id);
  });
  route("POST", "/notes", async (ctx) => p.notes.create(await ctx.body()));

  // Calendar
  route("GET", "/calendar", (ctx) => p.calendar.list({ fresh: ctx.url.searchParams.has("fresh") }));

  // Letterboxd
  route("GET", /^\/letterboxd\/([A-Za-z0-9_-]+)$/, (ctx) =>
    p.letterboxd.watchlist(ctx.match[1], { fresh: ctx.url.searchParams.has("fresh") }),
  );

  // Garmin
  route("GET", "/garmin/steps", (ctx) => {
    if (!p.garmin) throw new HttpError(503, "Garmin not configured", "unavailable");
    return p.garmin.steps({ fresh: ctx.url.searchParams.has("fresh") });
  });

  // Shared state
  route("GET", "/state", () => p.state.get());
  route("PATCH", "/state", async (ctx) => {
    const patch = await ctx.body();
    validatePatch(patch);
    return p.state.patch(patch);
  });

  // Anki (AnkiConnect proxy)
  route("POST", "/anki", async (ctx) => {
    if (!p.anki) throw new HttpError(503, "Anki proxy disabled", "unavailable");
    const { action, params } = await ctx.body();
    return p.anki(action, params);
  });

  // Claude chat: a stream of events, sent as NDJSON
  route("POST", "/claude/chat", async (ctx) => {
    if (!p.claude) throw new HttpError(503, "Claude bridge disabled", "unavailable");
    const body = await ctx.body();
    let context;
    if (body.includeContext !== false) {
      try {
        context = summaryToText(await buildSummary(p));
      } catch {}
    }
    const events = p.claude.chat({ prompt: body.prompt, sessionId: body.sessionId, model: body.model, context, signal: ctx.signal });
    return { [STREAM]: events };
  });

  return async function dispatch({ method, url, body, signal }) {
    let pathMatched = false;
    for (const r of routes) {
      const match =
        typeof r.pattern === "string" ? r.pattern === url.pathname && [url.pathname] : r.pattern.exec(url.pathname);
      if (!match) continue;
      pathMatched = true;
      if (r.method !== method) continue;
      try {
        const result = await r.handler({ url, match, body, signal });
        if (result && result[STREAM]) return { status: 200, stream: result[STREAM], found: true };
        return { status: 200, json: result, found: true };
      } catch (err) {
        return { status: statusFor(err), json: { error: err.message, code: err.code || "error" }, found: true };
      }
    }
    return {
      status: pathMatched ? 405 : 404,
      json: { error: pathMatched ? "Method not allowed" : "Not found", code: "not_found" },
      found: false,
    };
  };
}

const STREAM = Symbol("stream");
