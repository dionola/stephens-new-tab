import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { UiContext } from "../../contexts/ui";
import { toggleFocus } from "../../db/action";
import { db } from "../../db/state";
import { DB } from "../../lib";
import { useValue } from "../../lib/db/react";
import { streamClaude } from "../../plugins/shared/claude";
import { companion, CompanionError } from "../../plugins/shared/companion";
import { startFocus, stopFocus } from "../../plugins/shared/focusMode";
import { localDateKey } from "../../plugins/shared/format";
import { Markdown } from "../../plugins/shared/Markdown";
import {
  Playlists,
  SpotifyItem,
  getPlaylists,
  openSpotifySearch,
  playUri,
  searchSpotify,
} from "../../plugins/shared/spotifyLibrary";
import { toolLabel } from "../../plugins/widgets/claude/types";
import { PRESETS } from "../../theme/ThemeSettings";
import { defaultTheme } from "../../theme/theme";
import { Icon } from "../../views/shared";
import { AMBIENCE_KEY, Ambience, withDefaults } from "../ambience";
import { RECIPES, SCENES_KEY, SavedScene } from "../scenes";
import { applyRecipe, applySnapshot, undoScene } from "../sceneActions";
import { innerShuffle } from "../shuffle";
import { ShuffleKind, shuffle } from "../shuffleActions";
import { AUTO_KEY, LAST_KEY, defaultAuto } from "../autoShuffle";
import {
  Command,
  Match,
  looksLikeQuestion,
  looksLikeUrl,
  matchesWords,
  musicQuery,
  parseMinutes,
  rank,
  toUrl,
} from "./commands";
import "./Palette.sass";

type Outcome = string | void | "close";
type Extra = "search" | "url" | "ask" | "music" | "spotify-search";
type Item = Match & {
  extra?: Extra;
  uri?: string;
  image?: string | null;
  sub?: string | null;
};

const KIND_ICON: Record<string, string> = {
  track: "music",
  artist: "user",
  album: "disc",
  playlist: "list",
};

const musicItem = (it: SpotifyItem, group: string): Item => ({
  command: {
    id: `music-${it.uri}`,
    title: it.name,
    group,
    icon: KIND_ICON[it.kind ?? "playlist"] ?? "music",
  },
  arg: null,
  score: 0,
  extra: "music",
  uri: it.uri,
  image: it.image,
  sub: it.sub,
});
type Runnable = Command & {
  run: (arg: string | null) => Outcome | Promise<Outcome>;
};

/** Ask a background (Places, Letterboxd, Discover) to move on. */
export const stepBackground = (delta: 1 | -1) =>
  window.dispatchEvent(new CustomEvent("plus:background", { detail: delta }));

const companionMessage = (e: unknown) =>
  e instanceof CompanionError && e.code === "offline"
    ? "The companion isn't running (npm run companion)"
    : (e as Error).message;

function buildCommands(
  ui: { toggleSettings: () => void },
  saved: SavedScene[],
  ambience: Ambience,
): Runnable[] {
  const setAmbience = (patch: Partial<Ambience>) =>
    DB.put(db, AMBIENCE_KEY, { ...ambience, ...patch });
  const spotify = (action: string, label: string): Runnable => ({
    id: `spotify-${action}`,
    title: label,
    group: "Music",
    icon:
      action === "next"
        ? "skip-forward"
        : action === "previous"
          ? "skip-back"
          : "play",
    keywords: "spotify music song track",
    companion: true,
    run: async () => {
      await companion(`/spotify/${action}`, { method: "POST", body: {} });
      return "close";
    },
  });

  return [
    // Verb commands first: these win whenever their verb is typed.
    {
      id: "ask",
      title: "Ask Claude",
      group: "Claude",
      icon: "message-circle",
      verbs: ["ask", "?"],
      arg: "text",
      argHint: "Answer appears right here",
      keywords: "claude ai question",
      companion: true,
      run: () => undefined, // handled by the view (streams inline)
    },
    {
      id: "remind",
      title: "Add a reminder",
      group: "Capture",
      icon: "check-circle",
      verbs: ["remind", "reminder", "todo"],
      arg: "text",
      argHint: "Adds to Apple Reminders",
      keywords: "apple reminders task",
      companion: true,
      run: async (arg) => {
        if (!arg) return "Type the reminder after “remind”";
        await companion("/reminders", { method: "POST", body: { name: arg } });
        return `Added “${arg}” to Reminders`;
      },
    },
    {
      id: "note",
      title: "Quick note",
      group: "Capture",
      icon: "edit-3",
      verbs: ["note"],
      arg: "text",
      argHint: "Saves a new Apple Note",
      keywords: "apple notes write",
      companion: true,
      run: async (arg) => {
        if (!arg) return "Type the note after “note”";
        await companion("/notes", {
          method: "POST",
          body: { title: arg.slice(0, 80), body: arg },
        });
        return "Saved to Notes";
      },
    },
    {
      id: "today",
      title: "Set today's focus",
      group: "Focus",
      icon: "target",
      verbs: ["today", "goal"],
      arg: "text",
      argHint: "Shown by the Daily Focus widget",
      keywords: "daily focus main goal",
      companion: true,
      run: async (arg) => {
        if (!arg) return "Type your focus after “today”";
        await companion("/state", {
          method: "PATCH",
          body: { focus: { text: arg, done: false, date: localDateKey() } },
        });
        window.dispatchEvent(new Event("plus:state"));
        return `Today: ${arg}`;
      },
    },
    {
      id: "focus",
      title: "Start Focus Mode",
      group: "Focus",
      icon: "eye-off",
      verbs: ["focus", "timer"],
      arg: "minutes",
      argHint: "e.g. focus 50 — blocks distracting sites in the extension",
      keywords: "deep work concentrate block",
      run: async (arg) => {
        const mins = arg ? parseMinutes(arg) : 25;
        await startFocus(mins ?? 25);
        return `Focus Mode on for ${mins ?? 25} minutes`;
      },
    },
    {
      id: "unfocus",
      title: "End Focus Mode",
      group: "Focus",
      icon: "eye",
      keywords: "stop focus",
      run: async () => (await stopFocus(), "Focus Mode ended"),
    },

    // Background
    {
      id: "bg-next",
      title: "Next background",
      group: "Background",
      icon: "arrow-right",
      keywords: "photo film skip",
      run: () => (stepBackground(1), "close"),
    },
    {
      id: "bg-prev",
      title: "Previous background",
      group: "Background",
      icon: "arrow-left",
      keywords: "photo film back",
      run: () => (stepBackground(-1), "close"),
    },
    {
      id: "widgets",
      title: "Hide / show widgets",
      group: "Background",
      icon: "eye",
      keywords: "toggle clean minimal wallpaper",
      run: () => (toggleFocus(), "close"),
    },

    // Shuffle
    ...(
      [
        ["all", "Shuffle everything", "random surprise mix"],
        ["background", "Shuffle background", "random wallpaper photo"],
        ["inside", "Shuffle inside this background", "random topics colours story film"],
        ["widgets", "Shuffle widgets", "random arrange layout move"],
        ["look", "Shuffle look", "random font colour theme"],
      ] as [ShuffleKind, string, string][]
    )
      .filter(([kind]) => kind !== "inside" || innerShuffle(DB.get(db, "background").key))
      .map<Runnable>(([kind, title, keywords]) => ({
        id: `shuffle-${kind}`,
        title,
        group: "Shuffle",
        icon: "shuffle",
        keywords,
        run: () => (shuffle(kind), "close"),
      })),

    ...(
      [
        ["tab", "Auto shuffle every new tab"],
        ["daily", "Auto shuffle once a day"],
        ["off", "Auto shuffle off"],
      ] as const
    ).map<Runnable>(([mode, title]) => ({
      id: `auto-${mode}`,
      title,
      group: "Shuffle",
      icon: "repeat",
      keywords: "automatic refresh frequency",
      run: () => {
        const auto = { ...defaultAuto, ...(DB.get(db, AUTO_KEY as any) as object | undefined) };
        // Applies to wherever you are: also clears the home/away split.
        DB.put(db, AUTO_KEY as any, { ...auto, mode, home: undefined } as any);
        DB.put(db, LAST_KEY as any, Date.now() as any);
        return "close";
      },
    })),

    // Scenes
    ...RECIPES.map<Runnable>((r) => ({
      id: `scene-${r.key}`,
      title: `Scene: ${r.name}`,
      group: "Scenes",
      icon: "layout",
      keywords: r.description,
      run: () => (applyRecipe(r), "close"),
    })),
    ...saved.map<Runnable>((s) => ({
      id: `saved-${s.name}`,
      title: `Scene: ${s.name}`,
      group: "Scenes",
      icon: "bookmark",
      keywords: "saved layout",
      run: () => (applySnapshot(s.snapshot), "close"),
    })),
    {
      id: "scene-undo",
      title: "Undo scene change",
      group: "Scenes",
      icon: "rotate-ccw",
      keywords: "revert back",
      run: () => (undoScene() ? "close" : "Nothing to undo"),
    },

    // Ambience
    {
      id: "amb-drift",
      title: `${ambience.drift ? "Stop" : "Start"} slow drift`,
      group: "Ambience",
      icon: "move",
      keywords: "ken burns motion pan zoom",
      run: () => (setAmbience({ drift: !ambience.drift }), "close"),
    },
    {
      id: "amb-letterbox",
      title: `${ambience.letterbox ? "Leave" : "Go"} cinemascope`,
      group: "Ambience",
      icon: "film",
      keywords: "letterbox bars cinema widescreen",
      run: () => (setAmbience({ letterbox: !ambience.letterbox }), "close"),
    },
    {
      id: "amb-grain",
      title: `Film grain ${ambience.grain ? "off" : "on"}`,
      group: "Ambience",
      icon: "film",
      keywords: "noise texture cinema",
      run: () => (setAmbience({ grain: !ambience.grain }), "close"),
    },
    {
      id: "amb-vignette",
      title: `Vignette ${ambience.vignette ? "off" : "on"}`,
      group: "Ambience",
      icon: "aperture",
      keywords: "dark corners",
      run: () => (setAmbience({ vignette: !ambience.vignette }), "close"),
    },
    {
      id: "amb-idle",
      title: ambience.idleHide
        ? "Keep widgets visible"
        : "Hide widgets when idle",
      group: "Ambience",
      icon: "clock",
      keywords: "auto hide fade idle",
      run: () => (
        setAmbience({ idleHide: ambience.idleHide ? 0 : 15 }), "close"
      ),
    },
    {
      id: "amb-night",
      title: `Night dimming ${ambience.nightDim ? "off" : "on"}`,
      group: "Ambience",
      icon: "moon",
      keywords: "dark evening dim",
      run: () => (setAmbience({ nightDim: !ambience.nightDim }), "close"),
    },

    // Music
    spotify("playpause", "Play / pause music"),
    spotify("next", "Next track"),
    spotify("previous", "Previous track"),

    // Look
    ...PRESETS.map<Runnable>((p) => ({
      id: `theme-${p.name}`,
      title: `Theme: ${p.name}`,
      group: "Look",
      icon: "droplet",
      keywords: "style font colour",
      run: () => (
        DB.put(db, "data/plus-theme", { ...defaultTheme, ...p.theme }), "close"
      ),
    })),

    // App
    {
      id: "settings",
      title: "Open settings",
      group: "App",
      icon: "settings",
      keywords: "preferences customise",
      run: () => (ui.toggleSettings(), "close"),
    },
    {
      id: "fullscreen",
      title: "Toggle fullscreen",
      group: "App",
      icon: "maximize-2",
      run: () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen?.();
        return "close";
      },
    },
  ];
}

const PaletteView: React.FC<{ onClose: () => void; initial?: string }> = ({
  onClose,
  initial = "",
}) => {
  const ui = useContext(UiContext);
  const saved = (useValue(db, SCENES_KEY) as SavedScene[] | undefined) ?? [];
  const ambience = withDefaults(useValue(db, AMBIENCE_KEY));
  const commands = useMemo(
    () => buildCommands(ui, saved, ambience),
    [ui, saved, ambience],
  );

  const [input, setInput] = useState(initial);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [answer, setAnswer] = useState<{
    q: string;
    text: string;
    tool?: string;
    done: boolean;
  } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    const el = inputRef.current;
    if (el) el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  // Music: "play …" searches Spotify, "playlist …" swaps playlists.
  const music = musicQuery(input);
  const [lists, setLists] = useState<Playlists | null>(null);
  const [found, setFound] = useState<{
    q: string;
    connected: boolean;
    results: SpotifyItem[];
  } | null>(null);
  useEffect(() => {
    if (!music || lists) return;
    getPlaylists()
      .then(setLists)
      .catch(() => setLists({ connected: false, pins: [], mine: [], error: null }));
  }, [!!music]);
  useEffect(() => {
    if (music?.mode !== "play" || !music.q) return;
    const ctrl = new AbortController();
    const q = music.q;
    const t = setTimeout(
      () =>
        searchSpotify(q, ctrl.signal)
          .then((r) => setFound({ q, ...r }))
          .catch(() => {}),
      200,
    );
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [music?.mode, music?.q]);

  const musicMatches: Item[] | null = useMemo(() => {
    if (!music) return null;
    const pins = (lists?.pins ?? []).map((p) => musicItem(p, "Pinned"));
    const mine = (lists?.mine ?? []).map((p) => musicItem(p, "Your playlists"));
    const q = music.q;
    const byName = (items: Item[]) =>
      items.filter((i) => matchesWords(q, i.command.title));
    if (music.mode === "playlist" || !q) return byName([...pins, ...mine]).slice(0, 8);
    const results =
      found && found.q === q
        ? found.results.map((r) =>
            musicItem(r, r.kind === "track" ? "Song" : r.kind === "artist" ? "Artist" : r.kind === "album" ? "Album" : "Playlist"),
          )
        : [];
    const openApp: Item = {
      command: {
        id: "spotify-search",
        title: `Search “${q}” in Spotify`,
        group: found && !found.connected ? "Spotify app" : "Spotify",
        icon: "search",
      },
      arg: q,
      score: 0,
      extra: "spotify-search",
    };
    return [...results.slice(0, 6), ...byName([...pins, ...mine]).slice(0, 2), openApp];
  }, [music?.mode, music?.q, lists, found]);

  const normalMatches: Item[] =
    useMemo(() => {
      const ranked = rank(input, commands, 7);
      const q = input.trim();
      if (!q || ranked.some((m) => m.arg !== null)) return ranked;
      const extras: Item[] = [];
      const askItem = {
        command: {
          id: "ask-fallback",
          title: `Ask Claude “${q}”`,
          group: "Claude",
          icon: "message-circle",
        },
        arg: q,
        score: 0,
        extra: "ask" as const,
      };
      const question = looksLikeQuestion(q);
      if (looksLikeUrl(q))
        extras.push({
          command: {
            id: "url",
            title: `Open ${q}`,
            group: "Web",
            icon: "external-link",
          },
          arg: q,
          score: 0,
          extra: "url",
        });
      if (question) extras.push(askItem);
      extras.push({
        command: {
          id: "search",
          title: `Search the web for “${q}”`,
          group: "Web",
          icon: "search",
        },
        arg: q,
        score: 0,
        extra: "search",
      });
      if (!question && q.includes(" ")) extras.push(askItem);
      const strong = ranked.filter((m) => m.score > 600);
      const weak = ranked.filter((m) => m.score <= 600);
      return [...strong, ...extras, ...weak].slice(0, 8);
    }, [input, commands]);
  const matches = musicMatches ?? normalMatches;

  useEffect(() => setActive(0), [input]);

  const ask = async (q: string) => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setStatus(null);
    setAnswer({ q, text: "", done: false });
    try {
      await streamClaude(
        { prompt: q, includeContext: true },
        (e) => {
          if (e.type === "text")
            setAnswer(
              (a) => a && { ...a, text: a.text + e.text, tool: undefined },
            );
          else if (e.type === "tool")
            setAnswer((a) => a && { ...a, tool: toolLabel(e.name) });
          else if (e.type === "error")
            setStatus({ text: e.message, error: true });
        },
        ctrl.signal,
      );
    } catch (e) {
      setStatus({ text: companionMessage(e), error: true });
    } finally {
      setAnswer((a) => a && { ...a, done: true, tool: undefined });
    }
  };

  const run = async (m: (typeof matches)[number] | undefined) => {
    if (!m) return;
    if (m.extra === "music" || m.extra === "spotify-search") {
      try {
        if (m.extra === "music") await playUri(m.uri!);
        else await openSpotifySearch(m.arg!);
        return onClose();
      } catch (e) {
        return setStatus({ text: companionMessage(e), error: true });
      }
    }
    if (m.extra === "url") return void (window.location.href = toUrl(m.arg!));
    if (m.extra === "search")
      return void (window.location.href = `https://www.google.com/search?q=${encodeURIComponent(m.arg!)}`);
    if (m.extra === "ask" || m.command.id === "ask") {
      if (!m.arg) return setInput("ask ");
      setInput("");
      return ask(m.arg);
    }
    const cmd = commands.find((c) => c.id === m.command.id);
    if (!cmd) return;
    if (cmd.verbs && cmd.arg === "text" && !m.arg) {
      setInput(cmd.verbs[0] + " ");
      inputRef.current?.focus();
      return;
    }
    try {
      const out = await cmd.run(m.arg);
      if (out === "close") return onClose();
      if (out) {
        setStatus({ text: out });
        setInput("");
      }
    } catch (e) {
      setStatus({ text: companionMessage(e), error: true });
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, matches.length - 1));
    } else if (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(matches[active]);
    }
  };

  return (
    <div
      className="Palette"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="Palette-box" role="dialog" aria-label="Command bar">
        <div className="Palette-input">
          <Icon name="command" size="1em" />
          <input
            ref={inputRef}
            autoFocus
            value={input}
            placeholder="Type a command, “play …”, “remind …”, “ask …”, or search"
            onChange={(e) => {
              setInput(e.target.value);
              setStatus(null);
            }}
            onKeyDown={onKeyDown}
            aria-label="Command"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </div>

        {answer && (
          <div className="Palette-answer">
            <div className="Palette-question">{answer.q}</div>
            {answer.text ? (
              <Markdown text={answer.text} />
            ) : (
              <div className="Palette-thinking">
                {answer.tool ? `Checking ${answer.tool}…` : "Thinking…"}
              </div>
            )}
            {answer.text && !answer.done && answer.tool && (
              <div className="Palette-thinking">Checking {answer.tool}…</div>
            )}
          </div>
        )}

        {status && (
          <div className={`Palette-status ${status.error ? "error" : ""}`}>
            {status.text}
          </div>
        )}

        {!(answer && !input) && (
          <ul className="Palette-list" role="listbox">
            {matches.map((m, i) => (
              <li
                key={m.command.id}
                role="option"
                aria-selected={i === active}
                className={i === active ? "active" : ""}
                onMouseMove={() => setActive(i)}
                onClick={() => run(m)}
              >
                {m.image ? (
                  <img className="Palette-thumb" src={m.image} alt="" />
                ) : (
                  <Icon name={m.command.icon ?? "chevron-right"} size="1em" />
                )}
                <span className="Palette-title">
                  {m.arg !== null && m.command.verbs ? (
                    <>
                      {m.command.title}
                      {m.arg ? <em> “{m.arg}”</em> : null}
                    </>
                  ) : (
                    m.command.title
                  )}
                  {m.sub && <small className="Palette-sub">{m.sub}</small>}
                  {i === active && m.command.argHint && m.arg !== null && (
                    <small>{m.command.argHint}</small>
                  )}
                </span>
                <span className="Palette-group">{m.command.group}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default PaletteView;
