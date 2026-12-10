import React from "react";
import { setBackground } from "../../db/action";
import { BackgroundDisplay, db } from "../../db/state";
import { useKey } from "../../lib/db/react";
import { backgroundConfigs, getConfig } from "../../plugins";
import { RECIPES } from "../../plus/scenes";
import { applyRecipe } from "../../plus/sceneActions";
import { innerShuffle } from "../../plus/shuffle";
import { shuffle } from "../../plus/shuffleActions";
import { Icon } from "../shared";
import Plugin from "../shared/Plugin";
import { BACKGROUNDS, entryFor } from "./catalogue";

const ORDER = Object.keys(BACKGROUNDS);
const sorted = [...backgroundConfigs].sort(
  (a, b) =>
    (ORDER.indexOf(a.key) + 1 || 99) - (ORDER.indexOf(b.key) + 1 || 99),
);

const Background: React.FC = () => {
  const [data, setData] = useKey(db, "background");
  const plugin = getConfig(data.key);
  const setDisplay = (display: Partial<BackgroundDisplay>) =>
    setData({ ...data, display: { ...data.display, ...display } });

  return (
    <div className="BackgroundSettings">
      <div className="Studio-tiles" role="radiogroup" aria-label="Background">
        {sorted.map((p) => {
          const e = entryFor(p.key, p.name);
          return (
            <button
              key={p.key}
              role="radio"
              aria-checked={p.key === data.key}
              className={`Studio-tile ${p.key === data.key ? "active" : ""}`}
              onClick={() => {
                if (p.key === data.key) return;
                // Now playing comes with its own layout: song centred, time and focus bottom left (Undo reverts).
                const listening = RECIPES.find((r) => r.key === "listening");
                if (p.key === "background/spotify" && listening) applyRecipe(listening);
                else setBackground(p.key);
              }}
              title={p.description}
            >
              <Icon name={e.icon} size={18} />
              <span>{e.name}</span>
            </button>
          );
        })}
      </div>

      {plugin && (
        <section className="Studio-section" key={data.id}>
          <div className="Studio-section-head">
            <h3>{entryFor(plugin.key, plugin.name).name}</h3>
            {innerShuffle(plugin.key) && (
              <button className="Studio-ghost" onClick={() => shuffle("inside")}>
                <Icon name="shuffle" size={13} />
                Shuffle inside
              </button>
            )}
          </div>
          <p className="Studio-lede">{plugin.description}</p>
          {plugin.settingsComponent && (
            <Plugin id={data.id} component={plugin.settingsComponent} />
          )}
        </section>
      )}

      {plugin?.supportsBackdrop && (
        <section className="Studio-section">
          <h3>Adjust</h3>
          <label className="Studio-slider">
            <span>Blur</span>
            <input
              type="range"
              min="0"
              max="50"
              step="2"
              value={data.display.blur}
              onChange={(e) => setDisplay({ blur: Number(e.target.value) })}
            />
          </label>
          <label className="Studio-slider">
            <span>Brightness</span>
            <input
              type="range"
              min="-1"
              max="1"
              step="0.1"
              value={data.display.luminosity}
              onChange={(e) =>
                setDisplay({ luminosity: Number(e.target.value) })
              }
            />
          </label>
        </section>
      )}
    </div>
  );
};

export default Background;
