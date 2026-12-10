import React, { FC } from "react";
import { API } from "../../types";
import { Data, PRESETS, defaultData } from "./logic";

const DesktopClockSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const d = { ...defaultData, ...data };
  const preset = PRESETS.find((p) => p.key === d.preset);
  return (
    <div className="plus-settings">
      <label>
        Style
        <select value={d.preset} onChange={(e) => setData({ ...d, preset: e.target.value as Data["preset"] })}>
          {PRESETS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {preset && <p className="plus-hint">Inspired by {preset.inspiration}.</p>}
      <label>
        <input type="checkbox" checked={d.hour12} onChange={(e) => setData({ ...d, hour12: e.target.checked })} /> 12-hour time
      </label>
      {d.preset === "simple-clean" && (
        <label>
          Your name
          <input type="text" value={d.name} onChange={(e) => setData({ ...d, name: e.target.value })} />
        </label>
      )}
      {d.preset === "mond" && (
        <label>
          <input type="checkbox" checked={d.showPlayer} onChange={(e) => setData({ ...d, showPlayer: e.target.checked })} /> Show the
          Mond music player (Spotify)
        </label>
      )}
      <p className="plus-hint">
        For the exact Mond look install the free Anurati font; otherwise Futura is used. Pair with Settings → Theme → "Clear".
      </p>
    </div>
  );
};

export default DesktopClockSettings;
