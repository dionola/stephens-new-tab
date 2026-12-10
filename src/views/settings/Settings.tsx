import React from "react";
import { UiContext } from "../../contexts/ui";
import { db } from "../../db/state";
import { useKeyPress } from "../../hooks";
import { useValue } from "../../lib/db/react";
import ScenesSettings from "../../plus/ScenesSettings";
import { UNDO_KEY, matchingRecipe } from "../../plus/scenes";
import { applyRecipe, capture, undoScene } from "../../plus/sceneActions";
import { shuffleRecipe } from "../../plus/shuffle";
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

/** A random scene with a random look; Undo puts everything back. */
export const shuffle = () =>
  applyRecipe(shuffleRecipe(Math.random, matchingRecipe(capture())));

const Settings: React.FC = () => {
  const { toggleSettings } = React.useContext(UiContext);
  const [tab, setTab] = React.useState<Tab>(initialTab);
  const canUndo = !!useValue(db, UNDO_KEY);
  const [spin, setSpin] = React.useState(0);

  useKeyPress(toggleSettings, ["Escape"]);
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
          <button
            className="Studio-shuffle"
            onClick={() => {
              shuffle();
              setSpin((n) => n + 1);
            }}
            title="Random scene, font and colours"
          >
            <span key={spin} className="Studio-shuffle-icon">
              <Icon name="shuffle" size={16} />
            </span>
            Shuffle
          </button>
          <button
            className="Studio-ghost"
            disabled={!canUndo}
            onClick={() => undoScene()}
            title="Back to how it was"
          >
            <Icon name="rotate-ccw" size={15} />
            Undo
          </button>
          <span className="Studio-keys">
            <kbd>⌘K</kbd> commands
          </span>
        </footer>
      </aside>
    </div>
  );
};

export default React.memo(Settings);
