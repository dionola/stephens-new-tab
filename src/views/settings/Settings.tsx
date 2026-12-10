import React from "react";
import { UiContext } from "../../contexts/ui";
import { db } from "../../db/state";
import { useKeyPress } from "../../hooks";
import { useValue } from "../../lib/db/react";
import ScenesSettings from "../../plus/ScenesSettings";
import { AUTO_KEY, defaultAuto, describeFrequency } from "../../plus/autoShuffle";
import { UNDO_KEY } from "../../plus/scenes";
import { undoScene } from "../../plus/sceneActions";
import { innerShuffle } from "../../plus/shuffle";
import { ShuffleKind, shuffle } from "../../plus/shuffleActions";
import ThemeSettings from "../../theme/ThemeSettings";
import { Icon } from "../shared";
import Background from "./Background";
import More from "./More";
import "./Settings.sass";
import Widgets from "./Widgets";

type Tab = "scenes" | "background" | "widgets" | "look" | "more";

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: "scenes", label: "Scenes", icon: "layers" },
  { key: "background", label: "Background", icon: "image" },
  { key: "widgets", label: "Widgets", icon: "grid" },
  { key: "look", label: "Look", icon: "droplet" },
  { key: "more", label: "More", icon: "sliders" },
];

const TAB_KEY = "newtab.settingsTab";
const initialTab = (): Tab => {
  const saved = sessionStorage.getItem(TAB_KEY) as Tab | null;
  return TABS.some((t) => t.key === saved) ? saved! : "scenes";
};

const SHUFFLES: Record<ShuffleKind, { label: string; hint: string }> = {
  all: { label: "Shuffle all", hint: "Scene, background, widgets and look" },
  background: { label: "Shuffle background", hint: "Any kind, with something new inside" },
  inside: { label: "Shuffle inside", hint: "Same kind: new photos, story, film or colours" },
  widgets: { label: "Shuffle widgets", hint: "Different widgets, in a new arrangement" },
  look: { label: "Shuffle look", hint: "Font, colour and card style" },
};
/** What the main button does on each tab. */
const TAB_SHUFFLE: Record<Tab, ShuffleKind> = {
  scenes: "all",
  background: "background",
  widgets: "widgets",
  look: "look",
  more: "all",
};

const Settings: React.FC = () => {
  const { toggleSettings } = React.useContext(UiContext);
  const [tab, setTab] = React.useState<Tab>(initialTab);
  const canUndo = !!useValue(db, UNDO_KEY);
  const [spin, setSpin] = React.useState(0);

  const [menu, setMenu] = React.useState(false);
  const background = useValue(db, "background");
  const auto = (useValue(db, AUTO_KEY) as typeof defaultAuto | undefined) ?? defaultAuto;
  const main = TAB_SHUFFLE[tab];
  const run = (kind: ShuffleKind) => {
    shuffle(kind);
    setSpin((n) => n + 1);
    setMenu(false);
  };

  useKeyPress(toggleSettings, ["Escape"]);
  React.useEffect(() => setMenu(false), [tab]);
  React.useEffect(() => sessionStorage.setItem(TAB_KEY, tab), [tab]);

  return (
    <div className="Settings">
      <a onClick={toggleSettings} className="fullscreen Settings-scrim" />

      <aside className="Studio" aria-label="Settings">
        <header className="Studio-head">
          <nav className="Studio-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                className={tab === t.key ? "active" : ""}
                onClick={() => setTab(t.key)}
              >
                <Icon name={t.icon} size={17} />
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
          <button
            className="Studio-close"
            onClick={toggleSettings}
            aria-label="Close settings"
            title="Close (Esc)"
          >
            <Icon name="x" size={18} />
          </button>
        </header>

        <div className="Studio-body" key={tab}>
          {tab === "scenes" && <ScenesSettings />}
          {tab === "background" && <Background />}
          {tab === "widgets" && <Widgets />}
          {tab === "look" && <ThemeSettings />}
          {tab === "more" && <More />}
        </div>

        <footer className="Studio-foot">
          <div className="Studio-split">
            <button className="Studio-shuffle" onClick={() => run(main)} title={SHUFFLES[main].hint}>
              <span key={spin} className="Studio-shuffle-icon">
                <Icon name="shuffle" size={16} />
              </span>
              {SHUFFLES[main].label}
            </button>
            <button
              className="Studio-more"
              onClick={() => setMenu(!menu)}
              aria-expanded={menu}
              aria-label="Choose what changes"
              title="Choose what changes"
            >
              <Icon name={menu ? "chevron-down" : "chevron-up"} size={15} />
            </button>
            {menu && (
              <div className="Studio-menu" role="menu">
                {(Object.keys(SHUFFLES) as ShuffleKind[])
                  .filter((k) => k !== "inside" || innerShuffle(background.key))
                  .map((k) => (
                    <button key={k} role="menuitem" onClick={() => run(k)}>
                      <b>{SHUFFLES[k].label}</b>
                      <small>{SHUFFLES[k].hint}</small>
                    </button>
                  ))}
                <button
                  role="menuitem"
                  className="Studio-menu-auto"
                  onClick={() => {
                    setTab("more");
                    setMenu(false);
                  }}
                >
                  <b>Auto shuffle…</b>
                  <small>
                    {auto.home ? `At home ${describeFrequency(auto)}` : `Now ${describeFrequency(auto)}`}
                  </small>
                </button>
              </div>
            )}
          </div>
          <button
            className="Studio-ghost"
            disabled={!canUndo}
            onClick={() => undoScene()}
            title="Back to how it was"
          >
            <Icon name="rotate-ccw" size={15} />
            Undo
          </button>
          <span className="Studio-keys" title="Command bar">
            <kbd>⌘K</kbd>
          </span>
        </footer>
      </aside>
    </div>
  );
};

export default React.memo(Settings);
