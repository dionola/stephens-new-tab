#!/usr/bin/env node
/**
 * Tabliss Plus companion: a tiny local server that lets the new tab talk to
 * macOS apps (Spotify, Reminders, Notes, Calendar), Letterboxd, Anki and Claude.
 *
 *   node companion/index.mjs            # real mode, port 4747
 *   node companion/index.mjs --mock     # deterministic demo data
 *   PORT=4848 node companion/index.mjs
 */
import os from "node:os";
import path from "node:path";
import { runJxa } from "./lib/osa.mjs";
import { createServer } from "./lib/server.mjs";
import { createSpotify } from "./lib/spotify.mjs";
import { createSpotifyLibrary } from "./lib/spotifyLibrary.mjs";
import { createReminders } from "./lib/reminders.mjs";
import { createNotes } from "./lib/notes.mjs";
import { createCalendar, nativeEventsRunner } from "./lib/calendar.mjs";
import { createLetterboxd } from "./lib/letterboxd.mjs";
import { createClaude } from "./lib/claude.mjs";
import { createState } from "./lib/state.mjs";
import { createAnki } from "./lib/anki.mjs";
import { createGarmin, pythonRunner } from "./lib/garmin.mjs";
import { createMockProviders, mockAsset } from "./lib/mock.mjs";

const args = new Set(process.argv.slice(2));
const mock = args.has("--mock") || process.env.TABLISS_COMPANION_MOCK === "1";
const port = Number(process.env.PORT) || (mock ? 4848 : 4747);
const dataDir = process.env.TABLISS_DATA_DIR || path.join(os.homedir(), ".tabliss-companion");
const quiet = args.has("--quiet");

const log = (...m) => quiet || console.log(new Date().toISOString(), ...m);

let providers;
if (mock) {
  providers = { ...createMockProviders({ port }), mockAsset };
} else {
  providers = {
    spotify: createSpotify({ run: runJxa }),
    spotifyLibrary: createSpotifyLibrary({
      file: path.join(dataDir, "spotify.json"),
      redirectUri: `http://127.0.0.1:${port}/spotify/callback`,
    }),
    reminders: createReminders({ run: runJxa }),
    notes: createNotes({ run: runJxa }),
    calendar: createCalendar({ events: nativeEventsRunner() }),
    letterboxd: createLetterboxd({ cacheDir: dataDir }),
    state: createState({ file: path.join(dataDir, "state.json") }),
    anki: createAnki(),
    garmin: createGarmin({ run: pythonRunner() }),
    claude: process.env.TABLISS_DISABLE_CLAUDE ? null : createClaude({ workDir: path.join(dataDir, "claude"), port }),
  };
}

const server = createServer(providers, { log });
server.listen(port, "127.0.0.1", () => {
  log(`Tabliss companion ${mock ? "(mock) " : ""}listening on http://127.0.0.1:${port}`);
  if (!mock && !args.has("--no-warm")) {
    // Warm slow caches so the first new tab is instant.
    providers.reminders.warm();
    providers.notes.warm();
    providers.calendar.warm();
  }
});

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.close(() => process.exit(0)));
