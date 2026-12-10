<h1 align="center">Tabliss Plus</h1>

<p align="center">A personal fork of <a href="https://github.com/joelshepherd/tabliss">Tabliss</a>: a calm, beautiful new tab with
focus tools, a local Mac companion (Spotify, Reminders, Notes, Calendar, Garmin), Claude, flashcards and a "Discover"
background that's a small treat every time you open a tab.</p>

![Rainmeter "Mond" setup](docs/screenshots/rainmeter-mond.jpg)

| | |
|---|---|
| ![Discover: on this day](docs/screenshots/discover-history.jpg) | ![Discover: kanji](docs/screenshots/discover-kanji.jpg) |
| ![Widgets](docs/screenshots/widgets.jpg) | ![Integrations (mock data)](docs/screenshots/integrations.jpg) |
| ![Discover: word](docs/screenshots/discover-word.jpg) | ![Focus mode](docs/screenshots/focus-mode-overlay.jpg) |

## What's new compared with Tabliss

Everything is optional — add only the widgets you want.

**Background first, fewer widgets**
- **Scenes**: one click sets the background, a few widgets, the theme and the mood together: *Calm* (a landscape and the time), *Cinema* (your Letterboxd watchlist in cinemascope with film grain), *Listening* (the current song as a caption), *Wander* (Discover, no widgets), *Deep work*, *Evening*. Your widget settings are kept, there's Undo, and you can save your own layouts.
- **Ambience**: hide widgets when idle (only the wallpaper and a film title stay), slow Ken Burns drift, a 2.39:1 cinemascope frame, film grain, vignette, and dimming at night.
- **Command bar** (<kbd>⌘K</kbd> or <kbd>/</kbd>): do things without widgets on screen. Try `remind call mum`, `note …`, `today finish the essay`, `focus 50`, or `ask pick me a film under 2 hours` (Claude answers inline). It also handles next/previous background, scenes, ambience, themes, Spotify, and web search or URLs.
- **Music search and playlists**: `play clairo` or the search button by the song controls finds songs, artists and albums and plays them in Spotify; `playlist …` swaps between your pinned playlists (paste links in the Spotify settings). Searching inside the tab needs a one-time, optional Spotify sign-in (your own free Spotify developer app, PKCE, no secret; the token stays in `~/.tabliss-companion/spotify.json`). Without it, `play …` opens Spotify's own search.
- **Captions**: the Letterboxd film-title look (spaced-out label, big serif title, faint controls) for **songs** (Spotify → *Caption*), your **next event** (Calendar → *Caption*: "In 25 min · Japanese class"), **weather** (big temperature), **today's focus**, and **photo credits** (Places → *Caption, bottom left*). Captions stay on screen when other widgets fade out while you're idle; only their controls hide. They mirror themselves in right-hand corners.
- Quiet styles for busier widgets: weather as one sentence ("Overcast and 12° in London."), percent clock as one line, steps as text.

**Focus**
- **Daily Focus**: "What is your main focus for today?", with streaks; suggests your most urgent Reminder; Claude can set it.
- **Pomodoro**: work/short/long cycles, survives reloads, countdown in the tab title, chime and notification. Can turn on the site blocker during work sessions.
- **Focus Mode**: timed session with a full-screen calm overlay, generated soundscapes (rain, waves, brown/pink/white noise). The **optional site blocker** (Firefox build) shows a gentle "are you sure?" page instead of sites on your list, with "continue for 5 minutes".
- **Flashcards (SRS)**: SM-2 spaced repetition on every tab. JLPT N5 kanji built in; paste your own CSV/TSV deck; or review your real **Anki** deck through AnkiConnect.
- Habit tracker, countdowns, percent clock (day/week/month/year), world clocks, mantras, breathing orb.

**Your Mac, via the local companion**
- **Spotify** now playing: as a widget (caption with album art, card, pill, minimal, *Mond*, *Monstercat visualizer*) or as the whole background, with controls. The background shows a **photo of the artist** (from their Wikipedia page via Wikimedia Commons, credited, cached per artist for a month); only wide, full-screen photos are used (searched on the artist's page and across Commons, a different one per song), and artists without a usable photo fall back to the artwork.
- **Apple Reminders** (list, add, complete), **Apple Notes** (recent/pinned, quick capture, "summarise with Claude"), **Apple Calendar** (today and tomorrow).
- **Garmin** steps: goal ring and the last 7 days.

**Backgrounds**
- **Letterboxd watchlist**: films you want to watch next, full-bleed backdrops with a film card.
- **Places**: 150+ topics of Wikimedia Commons *featured pictures*: 55 countries, 44 cities, nature, architecture, urban, all without an API key.
- **Discover**: a different story every tab: a country spotlight (photo, flag, globe, famous foods, facts), a public-domain masterpiece, NASA's picture of the day, "on this day", a beautiful word, an N5 kanji, or a snapshot of *your* day.

**Claude**
- **Ask Claude** widget: chat in the new tab through your local `claude` CLI (uses your own subscription). Claude can read and act on the dashboard (reminders, notes, calendar, Spotify, focus).
- **MCP server**: use the same tools from Claude Desktop or Claude Code ("set my focus to…", "what's on my watchlist?").

**Looks**
- Global theme: card style, accent, font, corner radius, *Photo Match* (accent sampled from the background).
- Clock presets recreated from minimal Rainmeter skins: **Mond**, **Simple Clean**, **Elegant**, plus stacked, words and lowercase styles.

**Performance and privacy**
- Every plugin is code-split and loaded only when you use it. Upstream's Sentry reporting has been removed, so nothing is sent anywhere. The main bundle is 767 → 445 KiB, and widgets render about 40 ms after a reload (`scripts/perf.mjs`).
- The companion listens on `127.0.0.1` only. It checks the Host header (DNS rebinding), uses an Origin allow-list, and requires a custom header, so websites can't talk to it.

## Setup

```sh
npm install
npm run build:firefox          # extension in dist/firefox (also works in Zen)
npm run companion:install      # start the local companion at login (macOS LaunchAgent)
```

**Install in Firefox / Zen.** For a quick try, open `about:debugging` → *This Firefox* → *Load Temporary Add-on…* and pick `dist/firefox/manifest.json`. A temporary add-on is removed when the browser restarts. To keep it installed, either sign it as an unlisted add-on with `npx web-ext sign --channel unlisted` (needs free AMO API keys) or use a build that allows unsigned add-ons (`xpinstall.signatures.required = false`).

**Companion permissions.** The first time each integration runs, macOS asks to allow access to Reminders, Notes, Calendars and Spotify (System Settings → Privacy & Security → Automation / Calendars).

**Garmin.** Run `npm run garmin:login` once. It signs in through the unofficial Garmin Connect login (Garmin has no personal API keys) and stores session tokens only, never your password, in `~/.tabliss-companion`.

**Letterboxd.** Add the *Letterboxd watchlist* background and enter your username. Your watchlist must be public.

**Claude.**
- **New tab:** the *Ask Claude* widget needs the [`claude` CLI](https://docs.claude.com/en/docs/claude-code) signed in.
- **Claude Code:** `claude mcp add tabliss -s user -- node "$PWD/companion/mcp.mjs"`
- **Claude Desktop:** add this to `~/Library/Application Support/Claude/claude_desktop_config.json`:
  ```json
  { "mcpServers": { "tabliss": { "command": "node", "args": ["/path/to/tabliss/companion/mcp.mjs"] } } }
  ```

**Anki (optional).** Install the AnkiConnect add-on (code `2055492159`) and choose *Anki* as the deck source in the Flashcards widget.

## Development

```sh
npm run dev                # web build at http://localhost:8080
npm run companion:mock     # companion with deterministic fake data on :4848 (no Mac permissions needed)
npm test                   # unit tests (Jest)
npm run test:companion     # companion parsers + HTTP integration tests (node:test)
npm run test:e2e           # Playwright end-to-end tests; screenshots land in e2e/screenshots
npm run shot -- out.png '{"widgets":[{"key":"widget/pomodoro"}]}'   # ad-hoc screenshot
```

See [TODO.md](TODO.md) for the roadmap.

## Credits

Built on [Tabliss](https://github.com/joelshepherd/tabliss) by Joel Shepherd (GPL-3.0). Clock styles are inspired by the
Rainmeter skins *Mond* (Connect-R), *Simple Clean* (-HipHopium-) and *Elegant Clock* (TwistLemon). Their typefaces (Anurati, Antipasto, Futura) aren't
bundled, so install them locally for the exact look; Quicksand (OFL) is included. Photos come from Wikimedia Commons featured pictures
(credited on screen), artworks from the Art Institute of Chicago (public domain), and facts from Wikipedia.
