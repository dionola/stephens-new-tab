<h1 align="center">Diurne Tab</h1>

<p align="center"><b>Your day, in a few words.</b><br />
A new tab for Firefox, Zen and Chrome. It shows a real photograph and a few lines of text: the song that's playing,
your next event, today's focus. No charts and no clutter.</p>

![Diurne Tab: the Listening layout](site/assets/listening.jpg)

| | |
|---|---|
| ![Calm: a landscape, the time and the weather](site/assets/calm.jpg) | ![The command bar](site/assets/command.jpg) |
| ![Settings: looks and Shuffle](site/assets/settings.jpg) | ![Discover: a kanji](docs/screenshots/discover-kanji.jpg) |

Diurne Tab is the first app in **Diurne**, a small set of apps for the day. **Diurne Companion** is a separate,
optional app for macOS that lets the tab see your Mac: Spotify, Calendar, Reminders, Notes, Garmin and Claude. More
Diurne apps, such as Diurne Alarm, are coming soon.

- **Website:** [`site/`](site/index.html) (for diurne.app)
- **Design language:** [docs/design.md](docs/design.md). Read it before adding anything to the dashboard.

---

## Contents

- [What it does](#what-it-does)
- [Install Diurne Tab](#install-diurne-tab)
- [Diurne Companion](#diurne-companion)
- [Keyboard and backups](#keyboard-and-backups)
- [Privacy](#privacy)
- [Development](#development)
- [Credits and licence](#credits-and-licence)

---

## What it does

Everything is optional. Diurne Tab starts with a photo and the time, and you add only what you want.

### Scenes

A scene sets the background, a few widgets, the look and the mood in one click. You can save your own, and Undo
is always in the settings footer.

| Scene | What you see |
| --- | --- |
| **Calm** | A landscape and the time. Fades away when you're idle. |
| **Cinema** | Your Letterboxd watchlist in cinemascope, with film grain. |
| **Listening** | The song, centred over a photo of the artist. The time and today's focus sit small in the bottom left. |
| **Wander** | A new story every tab. No widgets at all. |
| **Deep work** | Today's focus and a timer, on your current background. |
| **Evening** | Night cities and auroras, gently dimmed. |

**Shuffle** works at whatever level you like, and Undo puts it back. The button follows the tab you're on, and the
arrow beside it lists every option (they're in the command bar too):

- **All**: may jump to another scene or stay on yours, and always changes what's inside.
- **Background**: any kind that's ready to use, including the one you have, with something new inside.
- **Inside**: same kind, new contents: a photo mix from one category, a story, a film, a song layout or colours.
  Your own photo topics are kept; *Back to my topics* returns to them.
- **Widgets**: different widgets in a new arrangement. *Settings → Widgets → When you shuffle* picks how many come
  in and which may be swapped; anything unticked (your clock, by default) stays. Only widgets that show you something
  are shuffled: controls and things you type into (focus mode, Pomodoro, to-dos, search, links and so on) are never
  added, removed or moved. A widget that comes back keeps its settings. Switch *Swap widgets too* off to only move
  them around.
- **Look**: font, accent colour, card style and corners.

**Auto shuffle** (Settings → More) does it for you: never (the default), every new tab, every so many seconds,
minutes or hours, or once a day, changing whichever level you choose. Timers pause while settings are open.
*Different when I'm out* remembers your current network as home and lets you pick another frequency elsewhere,
for example every new tab at home and never outside. It needs the companion, which keeps only a hash of the
router's signature in your settings. Automatic shuffles never swap scenes, and only ever swap the widgets you allow.

### Backgrounds

- **Photos** (Places): Wikimedia Commons *featured pictures* in 263 topics across 18 categories: nature,
  architecture, 55 countries, 44 cities, animals, underwater, plants, sky and weather, space, art, abstract and
  texture, food, transport, interiors, culture and seasons. Each one is credited, and no API key is needed.
- **Now playing**: Spotify as the whole screen. It looks for a wide photo of the artist on Wikipedia, then on
  Wikimedia Commons, and picks a different one for each song. If none is found, it blurs Spotify's own artist picture
  or the album art and takes the accent colour from it. The photo is softly blurred so the song stands out; adjust it with *Photo blur*.
  Choosing this background applies the Listening layout.
- **Watchlist**: films from your public Letterboxd watchlist, full-bleed, with a serif caption.
- **Discover**: a different small story each tab: a country, a public-domain painting, NASA's picture of the day,
  "on this day", a beautiful word, or an N5 kanji.
- **Others**: Unsplash, your own photos, gradients, a plain colour, and GIFs.
- **Ambience** (optional): idle fade, slow drift, cinemascope frame, film grain, vignette, and dimming at night.

### Words, not widgets

The dashboard follows one rule: say it in a sentence. Most widgets can be shown as an **editorial caption**, in the
same style as the film caption. A caption has a small uppercase line, a serif title, and one quieter line under it.

| Widget | Caption |
| --- | --- |
| Now playing | NOW PLAYING · BLONDE / ***Nights*** / Frank Ocean, with faint controls and a search button |
| Next event | IN 20 MIN / ***Japanese class*** |
| Weather | ZERMATT · THURSDAY / ***5° Overcast*** / Feels like 1° · Humidity 63% |
| Today's focus | TODAY / ***Finish the essay draft***, with a streak |
| Photo credit | The place name as a caption, or a small credit in the corner |

There are also:

- clocks, including styles recreated from the Rainmeter skins *Mond*, *Simple Clean* and *Elegant*;
- world clocks, a Pomodoro timer and Focus mode;
- flashcards, using SM-2 spaced repetition with JLPT N5 kanji, your own CSV deck, or Anki;
- habits, countdowns, quotes, links and notes.

### Command bar

Press <kbd>⌘K</kbd> or <kbd>/</kbd> anywhere on the tab.

| Type | It does |
| --- | --- |
| `play frank ocean` | Finds songs, artists and albums and plays them in Spotify |
| `playlist sunday` | Switches to one of your pinned playlists |
| `remind call mum friday` | Adds an Apple Reminder |
| `note …` | Adds an Apple Note |
| `today finish the essay` | Sets today's focus |
| `focus 50` | Starts a 50-minute focus session |
| `calm`, `cinema`, `evening` | Switches the scene |
| `ask …` or any question | Asks Claude and shows the answer inline |
| anything else | Searches the web or opens the URL |

### Settings

Press <kbd>S</kbd> or click the gear. Settings is one sidebar with five tabs:

- **Scenes**: pick, save and name layouts, and turn on the mood switches (ambience).
- **Background**: tiles for each background, then its options, blur and brightness.
- **Widgets**: add widgets from a searchable picker grouped by kind. Each widget has its own options, a 3×3 position
  grid, size, font and colour.
- **Look**: theme presets, card style (Clear, Frosted, Solid or Outline), corners, font, accent colour, and *Match
  the photo*.
- **More**: language and time zone, back up, restore or start over, and keyboard shortcuts.

---

## Install Diurne Tab

You need [Node.js](https://nodejs.org) 18 or newer.

```sh
git clone https://github.com/dionola/stephens-new-tab.git diurne
cd diurne
npm install
npm run build:firefox     # Firefox and Zen → dist/firefox
npm run build:chromium    # Chrome, Arc, Brave, Edge → dist/chromium
```

> Use `npm run build:firefox`. `BUILD_TARGET=firefox npm run build` quietly builds the *web* version instead.

**Firefox and Zen**

1. Open `about:debugging`, then *This Firefox*.
2. Choose *Load Temporary Add-on…* and pick `dist/firefox/manifest.json`.
3. After each rebuild, click *Reload* on the same page.

A temporary add-on is removed when the browser restarts. To keep it installed, do one of these:

- sign it as an unlisted add-on with `npx web-ext sign --channel unlisted` (this needs free AMO API keys);
- use a browser build that allows unsigned add-ons (`xpinstall.signatures.required = false`).

**Chrome, Arc, Brave and Edge**

1. Open `chrome://extensions` and turn on *Developer mode*.
2. Choose *Load unpacked* and pick `dist/chromium`.

---

## Diurne Companion

Diurne Companion is a small Node app that runs in the background on your Mac. Diurne Tab works without it. With it,
the tab can show:

- **Spotify**: the song, artwork, artist photo, controls, search and playlists
- **Apple Calendar**: today and tomorrow
- **Apple Reminders**: list, add and complete
- **Apple Notes**: recent and pinned notes, quick capture, and "summarise with Claude"
- **Garmin**: today's steps
- **Letterboxd**: your watchlist, cached
- **Claude**: the *Ask Claude* widget and command bar answers, through your own `claude` CLI

### Install

```sh
DIURNE_LETTERBOXD_USER=yourname npm run companion:install
```

The Letterboxd username is optional. This installs:

- a LaunchAgent, `app.diurne.companion`, that starts at login and listens on `127.0.0.1:4747`;
- a data folder, `~/.diurne`, which also holds the log (`~/.diurne/companion.log`).

The first time each integration runs, macOS asks to allow access to Spotify, Calendar, Reminders and Notes. You can
change these later in System Settings → Privacy & Security → Automation and Calendars. If a request fails the first
time, allow access and reload the tab.

To restart the companion:

```sh
launchctl kickstart -k gui/$(id -u)/app.diurne.companion
```

### Optional extras

**Search Spotify inside the tab.** Without setup, `play …` opens Spotify's own search. To see results in the command
bar instead:

1. Create a free app at [developer.spotify.com](https://developer.spotify.com/dashboard) with the redirect URI
   `http://127.0.0.1:4747/spotify/callback`.
2. Paste its Client ID into *Background → Now playing → Search Spotify from here instead of the app*.
3. Sign in once.

This uses PKCE, so no secret is needed. The token stays in `~/.diurne/spotify.json`.

**Garmin.** In Garmin Connect on the web, make a Personal API Key (*Settings → Personal API Key*), copy it, then run
`npm run garmin:key`. This is Garmin's official, read-only API. The key is saved to `~/.diurne/garmin-api-key`,
readable only by you. When it expires, copy a new one and run the command again.

**Claude.** The *Ask Claude* widget needs the [`claude` CLI](https://docs.claude.com/en/docs/claude-code), signed
in. The companion is also an MCP server, so Claude can read and change your dashboard ("set my focus to…",
"what's on my watchlist?").

For Claude Code:

```sh
claude mcp add diurne -s user -- node "$PWD/companion/mcp.mjs"
```

For Claude Desktop, add this to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{ "mcpServers": { "diurne": { "command": "node", "args": ["/path/to/diurne/companion/mcp.mjs"] } } }
```

**Anki.** Install the AnkiConnect add-on (code `2055492159`), then choose *Anki* as the deck in the Flashcards
widget.

---

## Keyboard and backups

| Key | Action |
| --- | --- |
| <kbd>⌘K</kbd> or <kbd>/</kbd> | Command bar |
| <kbd>S</kbd> | Settings |
| <kbd>W</kbd> | Hide or show widgets |
| <kbd>F</kbd> | Fullscreen |
| <kbd>Esc</kbd> | Close whatever is open |

To back up your setup, use *More → Your setup → Back up*. The file (`diurne-YYYY-MM-DD.json`) holds your settings,
not your photos or caches.

---

## Privacy

- **No account and no tracking.** Settings are stored in your browser. There are no analytics and no crash reports.
- **No API keys.** Photos come from Wikimedia Commons and weather from Open-Meteo.
- **The companion listens only on your own Mac** (`127.0.0.1`), and websites can't talk to it, because it:
  - checks the Host header, to block DNS rebinding;
  - accepts requests only from the extension's origin;
  - requires a custom `X-Diurne` header.
- **Tokens stay local.** Spotify tokens and your Garmin key live in `~/.diurne`, readable only by you.

---

## Development

```sh
npm run dev                 # web build at http://localhost:8080
npm run companion:mock      # companion with fake data on :4848 (no Mac permissions needed)
npm test                    # TypeScript + unit tests (Jest)
npm run test:companion      # companion parsers and HTTP tests (node:test)
npm run test:e2e            # Playwright end-to-end tests
npm run shot -- out.png '{"widgets":[{"key":"widget/pomodoro"}]}'   # one screenshot
node scripts/site-shots.mjs # landing page screenshots (dev server on 8090 + mock companion)
```

| Folder | What's there |
| --- | --- |
| `src/plugins` | Backgrounds and widgets, each code-split |
| `src/plus` | Scenes, Shuffle, ambience and the command bar |
| `src/views/settings` | The settings sidebar |
| `src/theme` | Looks, fonts and accent colours |
| `companion/` | Diurne Companion (Node, no dependencies) |
| `target/` | Browser manifests and icons |
| `site/` | The diurne.app landing page (static HTML and CSS) |
| `e2e/` | Playwright tests |

A few internal names still say `tabliss`: the IndexedDB stores (`tabliss/config`, `tabliss/cache`) and the Firefox
add-on id. They stay so existing settings keep working after an update.

See [TODO.md](TODO.md) for what's next.

---

## Credits and licence

Diurne Tab began as a fork of [Tabliss](https://github.com/joelshepherd/tabliss) by Joel Shepherd. It uses the same
licence, [GPL-3.0](LICENSE.txt).

Clock styles are inspired by the Rainmeter skins *Mond* (Connect-R), *Simple Clean* (-HipHopium-) and *Elegant
Clock* (TwistLemon). Their typefaces (Anurati, Antipasto, Futura) aren't bundled, so install them yourself for the
exact look; Quicksand (OFL) is included. Photos are Wikimedia Commons featured pictures, credited on screen.
Artworks come from the Art Institute of Chicago (public domain), and facts from Wikipedia.
