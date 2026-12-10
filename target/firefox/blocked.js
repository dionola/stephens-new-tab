const KEY = "tablissPlus.focusMode";
const params = new URLSearchParams(location.search);
const url = params.get("url");
const pattern = params.get("pattern");

try {
  document.getElementById("host").textContent = new URL(url).hostname.replace(/^www\./, "");
} catch (e) {}

const pad = (n) => String(n).padStart(2, "0");
async function render() {
  const state = (await browser.storage.local.get(KEY))[KEY];
  const el = document.getElementById("time");
  if (!state || !state.active || (state.endsAt && state.endsAt <= Date.now())) {
    // Focus is over: go where the user wanted.
    if (url) location.replace(url);
    return;
  }
  if (state.endsAt) {
    const s = Math.max(0, Math.round((state.endsAt - Date.now()) / 1000));
    el.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`;
  } else {
    el.textContent = "Stay on track";
  }
}
render();
setInterval(render, 1000);

document.getElementById("back").addEventListener("click", () => {
  if (history.length > 1) history.back();
  else location.replace(browser.runtime.getURL("index.html"));
});

document.getElementById("continue").addEventListener("click", async () => {
  const state = (await browser.storage.local.get(KEY))[KEY] || {};
  const allow = { ...(state.allow || {}), [pattern]: Date.now() + 5 * 60 * 1000 };
  await browser.storage.local.set({ [KEY]: { ...state, allow } });
  location.replace(url);
});
