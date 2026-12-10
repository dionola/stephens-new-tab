import http from "node:http";
import { validatePatch } from "./state.mjs";

export const VERSION = "1.0.0";

const ALLOWED_HOSTS = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/;
const ALLOWED_ORIGINS = [
  /^moz-extension:\/\/[a-z0-9-]+$/i,
  /^chrome-extension:\/\/[a-z]+$/i,
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
];

export function isAllowedOrigin(origin) {
  if (!origin || origin === "null") return false;
  return ALLOWED_ORIGINS.some((re) => re.test(origin));
}

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function readJson(req, limit = 1_000_000) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new HttpError(413, "Body too large", "too_large");
    chunks.push(c);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Invalid JSON", "bad_request");
  }
}

function statusFor(err) {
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

/**
 * Build a dashboard summary used by MCP tools and as Claude context.
 */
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
 */
export function createServer(p, { log = () => {} } = {}) {
  const routes = [];
  const route = (method, pattern, handler) => routes.push({ method, pattern, handler });

  route("GET", "/health", async () => ({ ok: true, version: VERSION, mock: !!p.mock }));
  route("GET", "/summary", async () => buildSummary(p));

  // Spotify
  route("GET", "/spotify", () => p.spotify.status());
  route("POST", "/spotify/play-uri", async (ctx) => p.spotify.playUri((await readJson(ctx.req)).uri));
  route("POST", "/spotify/open-search", async (ctx) => p.spotify.openSearch((await readJson(ctx.req)).q));
  if (p.spotifyLibrary) {
    const lib = p.spotifyLibrary;
    route("GET", "/spotify/account", () => lib.account());
    route("POST", "/spotify/account", async (ctx) => lib.setClientId((await readJson(ctx.req)).clientId ?? null));
    route("POST", "/spotify/account/disconnect", () => lib.disconnect());
    route("GET", "/spotify/search", (ctx) => lib.search(ctx.url.searchParams.get("q")));
    route("GET", "/spotify/playlists", () => lib.playlists());
    route("POST", "/spotify/pins", async (ctx) => lib.pin((await readJson(ctx.req)).url));
    route("POST", "/spotify/pins/remove", async (ctx) => lib.unpin((await readJson(ctx.req)).uri));
  }
  route("GET", "/spotify/artist", (ctx) => p.spotify.artist(ctx.url.searchParams.get("track")));
  route("POST", /^\/spotify\/(play|pause|playpause|next|previous|shuffle|repeat|seek|volume)$/, async (ctx) => {
    const body = await readJson(ctx.req);
    await p.spotify.control(ctx.match[1], body.value);
    return p.spotify.status();
  });

  // Reminders
  route("GET", "/reminders", (ctx) => p.reminders.list({ fresh: ctx.url.searchParams.has("fresh") }));
  route("POST", "/reminders", async (ctx) => p.reminders.add(await readJson(ctx.req)));
  route("POST", "/reminders/complete", async (ctx) => {
    const { id, completed = true } = await readJson(ctx.req);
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
    const { id } = await readJson(ctx.req);
    if (!id) throw new HttpError(400, "id is required", "bad_request");
    return p.notes.open(id);
  });
  route("POST", "/notes", async (ctx) => p.notes.create(await readJson(ctx.req)));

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
    const patch = await readJson(ctx.req);
    validatePatch(patch);
    return p.state.patch(patch);
  });

  // Anki (AnkiConnect proxy)
  route("POST", "/anki", async (ctx) => {
    if (!p.anki) throw new HttpError(503, "Anki proxy disabled", "unavailable");
    const { action, params } = await readJson(ctx.req);
    return p.anki(action, params);
  });

  // Claude chat — NDJSON stream
  route("POST", "/claude/chat", async (ctx) => {
    if (!p.claude) throw new HttpError(503, "Claude bridge disabled", "unavailable");
    const body = await readJson(ctx.req);
    let context;
    if (body.includeContext !== false) {
      try {
        context = summaryToText(await buildSummary(p));
      } catch {}
    }
    const ac = new AbortController();
    ctx.res.on("close", () => ac.abort());
    ctx.res.writeHead(200, { ...ctx.headers, "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" });
    try {
      for await (const ev of p.claude.chat({ prompt: body.prompt, sessionId: body.sessionId, model: body.model, context, signal: ac.signal })) {
        ctx.res.write(JSON.stringify(ev) + "\n");
      }
    } catch (e) {
      ctx.res.write(JSON.stringify({ type: "error", message: e.message }) + "\n");
      ctx.res.write(JSON.stringify({ type: "done" }) + "\n");
    }
    ctx.res.end();
    return undefined;
  });

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const headers = { Vary: "Origin" };
    if (origin && isAllowedOrigin(origin)) {
      headers["Access-Control-Allow-Origin"] = origin;
      headers["Access-Control-Allow-Headers"] = "Content-Type, X-Diurne, X-Tabliss";
      headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, OPTIONS";
      headers["Access-Control-Max-Age"] = "600";
    }
    const send = (status, body) => {
      res.writeHead(status, { ...headers, "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };

    // DNS-rebinding protection
    if (!ALLOWED_HOSTS.test(req.headers.host || "")) return send(403, { error: "Forbidden host", code: "forbidden" });
    // Block cross-site browser requests from arbitrary websites
    if (origin && !isAllowedOrigin(origin)) return send(403, { error: "Forbidden origin", code: "forbidden" });
    if (req.method === "OPTIONS") {
      res.writeHead(204, headers);
      return res.end();
    }

    const url = new URL(req.url, "http://127.0.0.1");
    const asset = p.mockAsset && /^\/mock\/(artwork|backdrop|poster)\/([a-z0-9]+)\.svg$/.exec(url.pathname);
    if (asset && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "image/svg+xml", "Access-Control-Allow-Origin": "*" });
      return res.end(p.mockAsset(asset[1], asset[2]));
    }
    // Spotify sign-in is a browser round trip, so these two can't carry X-Diurne.
    // /login only redirects to Spotify; /callback is bound to a one-time PKCE state.
    if (p.spotifyLibrary && req.method === "GET" && (url.pathname === "/spotify/login" || url.pathname === "/spotify/callback")) {
      const page = (title, body) => {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" });
        res.end(`<!doctype html><meta charset=utf-8><title>${title}</title><body style="font:16px -apple-system,system-ui;background:#111;color:#eee;display:grid;place-items:center;height:90vh;text-align:center"><div><h2 style="font-weight:500">${title}</h2><p style="opacity:.7">${body}</p></div>`);
      };
      const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
      try {
        if (url.pathname === "/spotify/login") {
          res.writeHead(302, { Location: p.spotifyLibrary.loginUrl() });
          res.end();
        } else if (url.searchParams.get("error")) {
          page("Spotify not connected", esc(url.searchParams.get("error")));
        } else {
          await p.spotifyLibrary.callback(url.searchParams.get("code"), url.searchParams.get("state"));
          page("Spotify connected", "You can close this tab. Search and your playlists are now in ⌘K on the new tab.");
        }
        log(`GET ${url.pathname} ${res.statusCode}`);
      } catch (e) {
        log(`GET ${url.pathname} error ${e.message}`);
        page("Spotify not connected", esc(e.message));
      }
      return;
    }
    // Require a custom header so simple cross-site form posts can never reach us.
    // X-Tabliss: older builds of the tab, until they're reloaded.
    if (url.pathname !== "/health" && req.headers["x-diurne"] !== "1" && req.headers["x-tabliss"] !== "1") {
      return send(403, { error: "Missing X-Diurne header", code: "forbidden" });
    }

    let pathMatched = false;
    for (const r of routes) {
      const match =
        typeof r.pattern === "string"
          ? r.pattern === url.pathname && [url.pathname]
          : r.pattern.exec(url.pathname);
      if (!match) continue;
      pathMatched = true;
      if (r.method !== req.method) continue;
      const started = Date.now();
      try {
        const result = await r.handler({ req, res, url, match, headers });
        if (result !== undefined) send(200, result);
        log(`${req.method} ${url.pathname} 200 ${Date.now() - started}ms`);
      } catch (err) {
        const status = statusFor(err);
        log(`${req.method} ${url.pathname} ${status} ${err.message}`);
        if (!res.headersSent) send(status, { error: err.message, code: err.code || "error" });
        else res.end();
      }
      return;
    }
    send(pathMatched ? 405 : 404, { error: pathMatched ? "Method not allowed" : "Not found", code: "not_found" });
  });

  return server;
}
