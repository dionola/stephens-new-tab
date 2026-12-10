/** Actions the new tab is allowed to send to AnkiConnect. */
export const ANKI_ACTIONS = new Set([
  "version",
  "deckNames",
  "findCards",
  "cardsInfo",
  "answerCards",
  "getNumCardsReviewedToday",
  "guiShowAnswer",
]);

/**
 * Proxy for AnkiConnect (https://foosoft.net/projects/anki-connect/), so the
 * extension doesn't need AnkiConnect's CORS allow-list configured.
 */
export function createAnki({ url = "http://127.0.0.1:8765", fetchImpl = globalThis.fetch } = {}) {
  return async (action, params = {}) => {
    if (!ANKI_ACTIONS.has(action)) {
      throw Object.assign(new Error(`Anki action not allowed: ${action}`), { code: "bad_request" });
    }
    let res;
    try {
      res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, version: 6, params }),
      });
    } catch {
      throw Object.assign(new Error("Anki is not running or AnkiConnect is not installed"), { code: "unavailable" });
    }
    const body = await res.json();
    if (body.error) throw Object.assign(new Error(body.error), { code: "bad_request" });
    return body.result;
  };
}
