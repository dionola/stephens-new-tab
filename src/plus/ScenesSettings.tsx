import React, { useState } from "react";
import { db } from "../db/state";
import { useValue } from "../lib/db/react";
import { DB } from "../lib";
import { AMBIENCE_KEY, IDLE_OPTIONS, withDefaults } from "./ambience";
import {
  RECIPES,
  SCENES_KEY,
  SavedScene,
  UNDO_KEY,
  matchingRecipe,
} from "./scenes";
import {
  applyRecipe,
  applySnapshot,
  capture,
  deleteScene,
  saveScene,
  undoScene,
} from "./sceneActions";
import "./Scenes.sass";

const Toggle: React.FC<{
  k: "drift" | "grain" | "vignette" | "letterbox" | "nightDim";
  label: string;
  hint: string;
}> = ({ k, label, hint }) => {
  const a = withDefaults(useValue(db, AMBIENCE_KEY));
  return (
    <label className="Scenes-toggle">
      <input
        type="checkbox"
        checked={a[k]}
        onChange={(e) =>
          DB.put(db, AMBIENCE_KEY, { ...a, [k]: e.target.checked })
        }
      />
      <span>
        {label}
        <small>{hint}</small>
      </span>
    </label>
  );
};

const ScenesSettings: React.FC = () => {
  const saved = (useValue(db, SCENES_KEY) as SavedScene[] | undefined) ?? [];
  const canUndo = !!useValue(db, UNDO_KEY);
  const ambience = withDefaults(useValue(db, AMBIENCE_KEY));
  const [name, setName] = useState("");
  const [last, setLast] = useState<string | null>(null);
  useValue(db, "background"); // re-render when the layout changes
  const active = matchingRecipe(capture());

  return (
    <div className="Scenes plus-settings">
      <h2>Scenes</h2>
      <p className="Scenes-intro">
        One click swaps the background, widgets and mood together. Your widget
        settings are kept.
      </p>
      <div className="Scenes-grid">
        {RECIPES.map((r) => (
          <button
            key={r.key}
            className={`Scenes-card scene-${r.key} ${active === r.key ? "applied" : ""}`}
            onClick={() => {
              applyRecipe(r);
              setLast(r.key);
            }}
          >
            <strong>{r.name}</strong>
            <span>{r.description}</span>
          </button>
        ))}
        {saved.map((s) => (
          <div
            key={s.name}
            className={`Scenes-card saved ${last === s.name ? "applied" : ""}`}
          >
            <button
              className="Scenes-saved-apply"
              onClick={() => {
                applySnapshot(s.snapshot);
                setLast(s.name);
              }}
            >
              <strong>{s.name}</strong>
              <span>
                Saved scene · {s.snapshot.widgets.length} widget
                {s.snapshot.widgets.length === 1 ? "" : "s"}
              </span>
            </button>
            <button
              className="Scenes-delete"
              aria-label={`Delete ${s.name}`}
              title="Delete"
              onClick={() => deleteScene(s.name)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="Scenes-actions">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveScene(name);
            setName("");
          }}
        >
          <input
            type="text"
            placeholder="Save current layout as…"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            type="submit"
            className="button--secondary"
            disabled={!name.trim()}
          >
            Save
          </button>
        </form>
        <button
          className="button--secondary"
          disabled={!canUndo}
          onClick={() => {
            undoScene();
            setLast(null);
          }}
        >
          Undo
        </button>
      </div>

      <h3>Ambience</h3>
      <label>
        Hide widgets when idle
        <select
          value={ambience.idleHide}
          onChange={(e) =>
            DB.put(db, AMBIENCE_KEY, {
              ...ambience,
              idleHide: Number(e.target.value),
            })
          }
        >
          {IDLE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <Toggle
        k="drift"
        label="Slow drift"
        hint="The photo pans and zooms very slowly"
      />
      <Toggle
        k="letterbox"
        label="Cinemascope"
        hint="Wide 2.39:1 frame with black bars"
      />
      <Toggle
        k="grain"
        label="Film grain"
        hint="Fine moving grain over the photo"
      />
      <Toggle k="vignette" label="Vignette" hint="Softly darkened corners" />
      <Toggle
        k="nightDim"
        label="Dim at night"
        hint="Darkens the wallpaper from 8pm, back by 7am"
      />
      <p className="Scenes-tip">
        Tip: press <kbd>⌘</kbd>
        <kbd>K</kbd> on the new tab for the command bar.
      </p>
    </div>
  );
};

export default ScenesSettings;
