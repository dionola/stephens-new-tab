# Diurne design language

Diurne Tab is made of **words over a photograph**. It looks like a film
title card or a magazine caption, not a dashboard. When something new is added,
it should feel like another line of type set over the picture, never another
box of data.

The starting point was the Letterboxd watchlist caption: a film title in a
serif face, a small uppercase line above it, a quiet line below, in the bottom
left corner of a full-bleed still. Every other part follows that model.

---

## Principles

1. **Say it in a sentence.** "Rain from 3 pm", "In 20 min · Japanese class",
   "Day 4 · Finish the essay". A phrase reads at a glance; a chart has to be
   decoded. No graphs, gauges, rings or sparklines on the dashboard.
2. **The photo is the subject.** Real photographs (landscapes, the artist on
   stage, a film still) fill the screen. Text sits in the corners and edges and
   leaves the middle of the image alone, unless it's the one thing on screen.
3. **One idea per corner.** At most one caption in each corner, and few corners
   in use. If two things share a corner, the second one is smaller.
4. **Quiet until touched.** Controls (play, skip, search) appear faded and come
   up on hover. Widgets can fade away entirely when you're idle.
5. **Nothing for its own sake.** No logos, badges, borders or panels on the
   dashboard. If removing something loses no meaning, remove it.

---

## The caption

The core component (`src/plugins/shared/Caption.tsx`). Every "words" widget
uses it: Now playing, the next calendar event, weather, today's focus, the
photo credit, the film.

```
  NOW PLAYING   BLONDE                 ← kicker · aside
  Nights                               ← title
  Frank Ocean                          ← sub
  ───────                              ← progress (optional)
  ⏮ ⏯ ⏭                                ← controls (optional, faded)
```

| Part | Role | Type |
| --- | --- | --- |
| **Kicker** | What kind of thing this is, or when: `NOW PLAYING`, `IN 20 MIN`, `TODAY` | Theme font, 0.72rem, weight 600, uppercase, tracking 0.2em, 78% opacity |
| **Aside** | One extra fact on the kicker line: album, calendar, location | Same line, 75% opacity, weight 500 |
| **Title** | The thing itself: song, event, film, focus, temperature | Serif (Iowan Old Style → Palatino → Georgia), weight 600, line-height 1.05, tracking −0.01em |
| **Suffix** | A small trailing note on the title: year, runtime | 0.5em of the title, 70% opacity, raised |
| **Sub** | Who / where: artist, director, "Overcast, rain later" | Theme font, 0.92rem, 80% opacity |
| **Progress** | Only when time is passing: a song, a timer | 2px line, 14rem wide, 22% track, 85% fill |
| **Controls** | Icon buttons, no labels | 60% opacity, 100% on hover |

**Sizes.** `sm` (1.35rem title), `md` (1.8rem), `lg` (2.2–4rem, scales with the
window). Use `lg` for the one hero caption on screen (the song when Spotify is
the background, the film, the temperature), `sm`/`md` for supporting ones.

**Alignment follows the corner.** Left slots align left, right slots align
right, centre slots centre. The kicker, controls and progress bar move with the
text. Corner captions sit `2.5vh × 3vw` in from the edge.

**Legibility comes from shadow, not boxes.** Text shadow
`0 2px 18px rgba(0,0,0,.45)` plus a soft radial scrim behind the caption
(`closest-side, rgba(0,0,0,.38) → transparent`). Never a solid or frosted card
behind a caption.

**Motion.** Captions rise 6px and fade in over 700 ms when their content
changes (new song, new photo). Nothing loops or pulses, except the small
equaliser bars while music plays. Everything respects
`prefers-reduced-motion`.

### Writing the words

- Sentence case for titles and sub lines, UPPERCASE only in the kicker.
- Lead with time when time matters: "In 20 min", "Now · until 4:30",
  "Tomorrow · 9:00".
- Use the middle dot `·` to join short facts. No pipes or slashes.
- Use real names and plain words: "Rain from 3 pm", not "Precip. 70%".
- Cut at a natural break (a dash, comma or bracket) rather than with "…".
  Photo titles go through `shortCaption`, which does this.

---

## Layouts that work

**Listening.** Spotify as the background. The song is a centred `lg` caption with
the album art above it, over a real photo of the artist (or their Spotify
picture, blurred, with colours matched). The clock (small) and today's
focus sit together in the bottom left.

**Cinema.** A film still from the watchlist in a 2.39:1 frame with grain. Film
caption bottom left, small time top right, song caption bottom right only
while something plays.

**Calm.** A landscape, the time, and nothing else. Fades out when idle.

Rule of thumb: **one hero, at most two supporting lines, the rest is photo.**

---

## Imagery

- Real photographs, landscape orientation, at least 1600px wide. No
  illustrations or stock-style graphics.
- Credit every photo, small and in the bottom right ("Photo · Name · CC BY-SA"),
  or as a caption if the photo is the subject.
- Ambience is subtle and optional: slow drift, vignette, film grain, letterbox,
  dimming at night. Each one should be barely noticeable on its own.
- When an image is used as a colour source (Photo Match, the Spotify fallback),
  take its dominant hue as the accent and use it only for small things:
  the progress bar, the active switch, a soft tint.

## Colour

- Text is white. Hierarchy comes from opacity (100 / 80 / 75 / 60 %), not
  from different colours.
- One accent colour (default warm gold `#f5c26b`), used sparingly: active
  states, progress, the Shuffle button.
- No coloured panels on the dashboard.

## Typography

- **Serif** for titles: Iowan Old Style, falling back to Palatino and Georgia.
- **Theme font** for everything else: the system font by default; Quicksand,
  Futura, Avenir, Helvetica Neue Light, Didot or SF Mono as options.
- Clocks use the theme font, large, with tight tracking.

---

## Settings (the sidebar)

Settings follow the same restraint, in a darker, quieter key.

- A frosted dark panel floating 12px from the left edge, 384px wide, 18px
  corners. The dashboard stays visible beside it.
- Five tabs (Scenes, Background, Widgets, Look, More): one job each, one
  tab visible at a time.
- **Show choices, don't list them**: tiles with icons for backgrounds, preview
  cards for themes ("12:30" set in each font and colour), fonts shown in
  themselves, a tiny screen to click for widget position.
- Every checkbox is a switch. Every section header is a small uppercase label.
- Help text is one or two short sentences at 56% opacity.
- **Shuffle** and **Undo** are always at the bottom, so trying something is
  never risky.
- Anything destructive asks once, inline ("Remove Weather?"), never with a
  pop-up dialog.

## Checklist for anything new

- [ ] Could this be a sentence instead of a graphic?
- [ ] Does it use `Caption` (or match it) on the dashboard?
- [ ] Is the photo still the biggest thing on screen?
- [ ] Do the controls stay faded until hovered?
- [ ] Is it readable on both a bright sky and a dark stage without a box?
- [ ] Does it work with reduced motion?
- [ ] Is it optional, and off unless chosen?
