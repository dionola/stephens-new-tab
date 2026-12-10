# Diurne Tab: feature checklist

## Next
- [ ] Host the landing page (`site/`) at diurne.app
- [ ] Sign the Firefox build as an unlisted add-on so it survives restarts
- [ ] Publish to addons.mozilla.org and the Chrome Web Store
- [ ] Diurne Companion as a signed Mac app instead of `npm run companion:install`
- [ ] Re-register the MCP server as `diurne` (`claude mcp add diurne …`)

Everything here is optional: each item is a separate background/widget you can add or remove in Settings.

## Priority (requested first)
- [x] Focus Mode widget — timed session, dims dashboard to essentials
  - [x] Optional site blocker (prompt, not a hard lock) — Firefox extension build
  - [x] Soundscapes (generated in-browser: rain, brown/white/pink noise)
- [x] Pomodoro timer widget — work/short/long breaks, survives tab reloads, chime + notification
- [x] Daily Focus / goal widget — "What is your main focus for today?", resets daily, syncs with Claude via companion

## Local integrations (companion server, macOS)
- [x] Companion server (127.0.0.1 only, origin + header checks, cached, LaunchAgent installer)
- [x] Letterboxd watchlist background (backdrops, film info card, prev/next/shuffle)
- [x] Spotify now playing — background (blurred artwork) and widget (pill/card/minimal) with controls
- [x] Apple Reminders widget — list, complete, add
- [x] Apple Notes widget — recent notes, pinned note, open in Notes, quick capture
- [x] Apple Calendar widget — today's/upcoming events

## Claude
- [x] Ask Claude widget — chat in the new tab via local `claude` CLI (uses your subscription)
- [x] MCP server — use Claude Desktop / Claude Code to read & control the dashboard (reminders, notes, Spotify, watchlist, daily focus, new-tab message)

## SRS
- [x] Flashcards widget with SM-2 scheduling
- [x] Built-in JLPT N5 kanji deck
- [x] Custom deck import (CSV/TSV)
- [x] Optional Anki sync via AnkiConnect (through companion)

## Momentum feature parity (all optional)
### Inspiration
- [ ] Daily photo/quote/mantra with skip/change (photo: existing Unsplash prev/next; quote: add skip)
- [x] Mantras (daily, custom list, skip)
- [ ] Add your own photos (existing Upload Images), quotes and mantras (custom lists)
- [x] Photo Match theme (sample background colour → accent colour for widgets)
- [x] Custom colours and fonts (per-widget Font and colour)
- [ ] Vision board (pinned image grid with captions)
### Focus
- [x] Top task shown in centre (Daily Focus can pull top Reminder / Todo)
- [x] Countdowns
### Tasks
- [x] To-do list (built in)
- [ ] Custom lists and colour labels for to-dos
- [ ] Task integrations: Apple Reminders (companion), Todoist (API token), GitHub issues/PRs (token)
### Organisation
- [x] Links / shortcuts, search bar (built in)
- [x] Notes with AI (summarise / ask Claude about a note)
- [ ] Tab Stash (save & restore open tabs — extension build)
### Info widgets
- [ ] Weather: 5-day forecast, hourly forecast, air quality
- [x] World clocks (multiple zones in one widget)
- [x] Percent clock (day / week / month / year progress)
- [x] Metrics / habit tracker with streaks
- [x] Breathing exercise

## Discover — "always a treat" surprise background
- [x] Random story per new tab, each with its own beautiful layout + matching background
  - [x] Country spotlight: country photo, flag, globe map, capital/population/languages/currency, famous foods (with photos), fun facts
  - [x] Masterpiece: public-domain artwork (Art Institute of Chicago) with museum label
  - [x] Space: NASA Astronomy Picture of the Day
  - [x] On this day (Wikipedia)
  - [x] Word of the day (beautiful/rare words)
  - [x] Kanji spotlight (from N5 deck)
  - [x] Personal snapshot: focus, pomodoros, reminders due, next event, streaks, steps
- [x] Settings: enable/weight each story type

## Health
- [x] Steps widget (ring + 7-day bars) from Garmin Connect (via companion; credentials stored locally only)

## Themes (minimal / sleek, Rainmeter-inspired)
- [x] Global Theme settings section (card style, accent, font, Photo Match)
- [x] Rainmeter-style clock widget with presets (Mond, Elegance, Simplicity, Sonder, …)
- [x] Monstercat/Lano-style now-playing for Spotify
- [x] Text weather sentence (Cleartext/Elegance style) — Weather → "Show as a sentence"

## Background-first (fewer widgets)
- [x] Scenes: one-click layouts (Calm, Cinema, Wander, Deep work, Evening) — swap background + widgets + theme + ambience, keep widget settings, Undo
- [x] Save your own layouts as scenes
- [x] Ambience: hide widgets when idle, slow drift (Ken Burns on every photo background), cinemascope frame, film grain, vignette, dim at night
- [x] Quiet styles for chart widgets: Percent Clock "minimal", Steps "just a line of text"
- [x] Command bar (⌘K or /): fuzzy commands with inline arguments — "remind …", "note …", "today …", "focus 50", "ask …" (Claude answers inline), next/previous background, scenes, ambience, themes, Spotify, web search / open URL
- [x] Captions (Letterboxd-style title) for Spotify, Calendar next event, Weather, Daily Focus and Places photo credits; stay visible when idle
- [x] Listening scene; Cinema shows the current song bottom right
- [x] Spotify background: artist photo (Wikipedia/Commons, disambiguates "Low"/"Air" via the album), caption layout with album art; album art in the caption widget
- [ ] Favourite / never-show-again for background photos and films
- [ ] Command bar: search Notes and Reminders, "film" (open current film), pomodoro control

## Quality
- [x] Unit tests (Jest: plugin logic; node:test: companion parsers)
- [x] Integration tests (companion HTTP server end-to-end with fake osascript + fixture HTML)
- [x] E2E tests (Playwright against web build + mock companion) with screenshots
- [x] Manually review screenshots of every feature
- [x] Firefox (Zen) extension build + install instructions
- [ ] Public GitHub repo + push

## Performance
- [x] Code-split every plugin (React.lazy + Suspense); main bundle 767 → 445 KiB
- [x] Remove upstream Sentry telemetry (privacy + ~300 KiB)
- [x] Benchmark: widgets visible ~40 ms after reload (scripts/perf.mjs)
- [ ] Replace feather-icons sprite (52 KiB) with only the icons used
- [ ] Lazy-load react-intl locale data per language
