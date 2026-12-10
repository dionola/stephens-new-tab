/* Tabliss Plus — Focus Mode site blocker (a prompt, not a hard lock). */
const KEY = "tablissPlus.focusMode";
const COMPANION = "http://127.0.0.1:4747";

let state = null;

async function load() {
  state = (await browser.storage.local.get(KEY))[KEY] || null;
}

function hostMatches(host, pattern) {
  const h = host.toLowerCase().replace(/^www\./, "");
  const p = String(pattern).trim().toLowerCase()
    .replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  return !!p && (h === p || h.endsWith("." + p));
}

function shouldBlock(url, now = Date.now()) {
  if (!state || !state.active || !state.blockSites) return false;
  if (state.endsAt && state.endsAt <= now) return false;
  let host;
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return false;
    host = u.hostname;
  } catch (e) {
    return false;
  }
  const pattern = (state.blocklist || []).find((p) => hostMatches(host, p));
  if (!pattern) return false;
  const allowedUntil = state.allow && state.allow[pattern];
  return !(allowedUntil && allowedUntil > now) ? pattern : false;
}

browser.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  if (!state) await load();
  const pattern = shouldBlock(details.url);
  if (!pattern) return;
  const target = browser.runtime.getURL(
    "blocked.html?url=" + encodeURIComponent(details.url) + "&pattern=" + encodeURIComponent(pattern),
  );
  browser.tabs.update(details.tabId, { url: target });
});

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[KEY]) state = changes[KEY].newValue || null;
});

// Pick up focus mode started/stopped by Claude through the companion.
async function pullCompanion() {
  try {
    const res = await fetch(COMPANION + "/state", { headers: { "X-Tabliss": "1" } });
    if (!res.ok) return;
    const remote = (await res.json()).focusMode;
    if (!state) await load();
    const local = state || { blockSites: true, blocklist: [], allow: {}, updatedAt: 0 };
    if (remote && remote.updatedAt > (local.updatedAt || 0) + 1000) {
      const next = {
        ...local,
        active: remote.active,
        endsAt: remote.endsAt || null,
        startedAt: remote.active ? remote.updatedAt : null,
        source: remote.active ? "claude" : null,
        allow: {},
        updatedAt: remote.updatedAt,
      };
      await browser.storage.local.set({ [KEY]: next });
    }
  } catch (e) {
    /* companion offline */
  }
}

load();
pullCompanion();
setInterval(pullCompanion, 30000);
