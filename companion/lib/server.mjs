import http from "node:http";
import { createRouter, HttpError } from "./router.mjs";

export { VERSION, buildSummary, summaryToText } from "./router.mjs";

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

/**
 * The local HTTP server: host/origin/header checks, then the shared route table.
 * @param {object} p providers: spotify, reminders, notes, calendar, letterboxd, claude, state, anki
 */
export function createServer(p, { log = () => {} } = {}) {
  const dispatch = createRouter(p);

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

    const started = Date.now();
    const ac = new AbortController();
    res.on("close", () => ac.abort());
    let bodyPromise;
    const out = await dispatch({ method: req.method, url, body: () => (bodyPromise ??= readJson(req)), signal: ac.signal });
    if (out.stream) {
      res.writeHead(200, { ...headers, "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" });
      try {
        for await (const ev of out.stream) res.write(JSON.stringify(ev) + "\n");
      } catch (e) {
        res.write(JSON.stringify({ type: "error", message: e.message }) + "\n");
        res.write(JSON.stringify({ type: "done" }) + "\n");
      }
      res.end();
    } else {
      send(out.status, out.json);
    }
    if (out.found) {
      log(`${req.method} ${url.pathname} ${out.status}${out.status === 200 ? ` ${Date.now() - started}ms` : ` ${out.json?.error}`}`);
    }
  });

  return server;
}
