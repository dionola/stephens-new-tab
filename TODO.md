# Tabliss Plus — feature checklist

Everything here is optional: each item is a separate background/widget you can add or remove in Settings.

## Priority (requested first)
- [ ] Focus Mode widget — timed session, dims dashboard to essentials
  - [ ] Optional site blocker (prompt, not a hard lock) — Firefox extension build
  - [ ] Soundscapes (generated in-browser: rain, brown/white/pink noise)
- [ ] Pomodoro timer widget — work/short/long breaks, survives tab reloads, chime + notification
- [ ] Daily Focus / goal widget — "What is your main focus for today?", resets daily, syncs with Claude via companion

## Local integrations (companion server, macOS)
- [ ] Companion server (127.0.0.1 only, origin + header checks, cached, LaunchAgent installer)
- [ ] Letterboxd watchlist background (backdrops, film info card, prev/next/shuffle)
- [ ] Spotify now playing — background (blurred artwork) and widget (pill/card/minimal) with controls
- [ ] Apple Reminders widget — list, complete, add
- [ ] Apple Notes widget — recent notes, pinned note, open in Notes, quick capture
- [ ] Apple Calendar widget — today's/upcoming events

## Claude
- [ ] Ask Claude widget — chat in the new tab via local `claude` CLI (uses your subscription)
- [ ] MCP server — use Claude Desktop / Claude Code to read & control the dashboard (reminders, notes, Spotify, watchlist, daily focus, new-tab message)
- [ ] Register MCP server with Claude Code + Claude Desktop

## SRS
- [ ] Flashcards widget with SM-2 scheduling
- [ ] Built-in JLPT N5 kanji deck
- [ ] Custom deck import (CSV/TSV)
- [ ] Optional Anki sync via AnkiConnect (through companion)

## Momentum feature parity (all optional)
### Inspiration
- [ ] Daily photo/quote/mantra with skip/change (photo: existing Unsplash prev/next; quote: add skip)
- [ ] Mantras (daily, custom list, skip)
- [ ] Add your own photos (existing Upload Images), quotes and mantras (custom lists)
- [ ] Photo Match theme (sample background colour → accent colour for widgets)
- [x] Custom colours and fonts (built into Tabliss widget display settings)
- [ ] Vision board (pinned image grid with captions)
### Focus
- [ ] Top task shown in centre (Daily Focus can pull top Reminder / Todo)
- [ ] Countdowns
### Tasks
- [x] To-do list (built in)
- [ ] Custom lists and colour labels for to-dos
- [ ] Task integrations: Apple Reminders (companion), Todoist (API token), GitHub issues/PRs (token)
### Organisation
- [x] Links / shortcuts, search bar (built in)
- [ ] Notes with AI (summarise / ask Claude about a note)
- [ ] Tab Stash (save & restore open tabs — extension build)
### Info widgets
- [ ] Weather: 5-day forecast, hourly forecast, air quality
- [ ] World clocks (multiple zones in one widget)
- [ ] Percent clock (day / week / month / year progress)
- [ ] Metrics / habit tracker with streaks
- [ ] Breathing exercise

## Discover — "always a treat" surprise background
- [ ] Random story per new tab, each with its own beautiful layout + matching background
  - [ ] Country spotlight: country photo, flag, globe map, capital/population/languages/currency, famous foods (with photos), fun facts
  - [ ] Masterpiece: public-domain artwork (Art Institute of Chicago) with museum label
  - [ ] Space: NASA Astronomy Picture of the Day
  - [ ] On this day (Wikipedia)
  - [ ] Word of the day (beautiful/rare words)
  - [ ] Kanji spotlight (from N5 deck)
  - [ ] Personal snapshot: focus, pomodoros, reminders due, next event, streaks, steps
- [ ] Settings: enable/weight each story type

## Health
- [ ] Steps widget (ring + 7-day bars) from Garmin Connect (via companion; credentials stored locally only)

## Themes (minimal / sleek, Rainmeter-inspired)
- [ ] Global Theme settings section (card style, accent, font, Photo Match)
- [ ] Rainmeter-style clock widget with presets (Mond, Elegance, Simplicity, Sonder, …)
- [ ] Monstercat/Lano-style now-playing for Spotify
- [ ] Text weather sentence (Cleartext/Elegance style)

## Later (noted, if time allows)
- [ ] Raycast-style command palette (⌘K / type-anywhere): fuzzy commands with inline arguments — "remind …", "focus 50", "ask …", "note …", "film", "play/pause/next", "timer 25", search notes/reminders

## Quality
- [ ] Unit tests (Jest: plugin logic; node:test: companion parsers)
- [ ] Integration tests (companion HTTP server end-to-end with fake osascript + fixture HTML)
- [ ] E2E tests (Playwright against web build + mock companion) with screenshots
- [ ] Manually review screenshots of every feature
- [ ] Firefox (Zen) extension build + install instructions
- [ ] Public GitHub repo + push
