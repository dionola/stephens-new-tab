import React from "react";
import { db } from "../db/state";
import { useKey } from "../lib/db/react";
import { ACCENTS, CardStyle, FONTS, Theme, defaultTheme } from "./theme";

const CARD_STYLES: { key: CardStyle; name: string }[] = [
  { key: "glass", name: "Frosted glass" },
  { key: "clear", name: "Clear (text on wallpaper, Rainmeter-style)" },
  { key: "solid", name: "Solid dark" },
  { key: "outline", name: "Outline" },
];

export const PRESETS: { name: string; theme: Partial<Theme> }[] = [
  { name: "Default", theme: defaultTheme },
  { name: "Mond", theme: { cardStyle: "clear", font: "quicksand", accent: "#fa7e00", corners: "round" } },
  { name: "Simple Clean", theme: { cardStyle: "clear", font: "futura", accent: "#ffffff", corners: "square" } },
  { name: "Elegant", theme: { cardStyle: "clear", font: "helvetica-light", accent: "#f5c26b" } },
  { name: "Cinema", theme: { cardStyle: "solid", font: "serif", accent: "#00e054", corners: "soft" } },
  { name: "Photo Match", theme: { cardStyle: "glass", photoMatch: true } },
];

const ThemeSettings: React.FC = () => {
  const [stored, setStored] = useKey(db, "data/plus-theme");
  const theme = { ...defaultTheme, ...(stored as Partial<Theme> | undefined) };
  const set = (patch: Partial<Theme>) => setStored({ ...theme, ...patch });

  return (
    <div className="ThemeSettings plus-settings">
      <h2>Theme</h2>
      <div className="ThemeSettings-presets">
        {PRESETS.map((p) => (
          <button key={p.name} className="button--secondary" onClick={() => set({ ...defaultTheme, ...p.theme })}>
            {p.name}
          </button>
        ))}
      </div>
      <label>
        Widget style
        <select value={theme.cardStyle} onChange={(e) => set({ cardStyle: e.target.value as CardStyle })}>
          {CARD_STYLES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Font
        <select value={theme.font} onChange={(e) => set({ font: e.target.value })}>
          {FONTS.map((f) => (
            <option key={f.key} value={f.key}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Corners
        <select value={theme.corners} onChange={(e) => set({ corners: e.target.value as Theme["corners"] })}>
          <option value="round">Round</option>
          <option value="soft">Soft</option>
          <option value="square">Square</option>
        </select>
      </label>
      <div>
        Accent colour
        <div className="ThemeSettings-swatches">
          {ACCENTS.map((a) => (
            <button
              key={a}
              aria-label={`Accent ${a}`}
              className={a === theme.accent ? "selected" : ""}
              style={{ background: a }}
              onClick={() => set({ accent: a, photoMatch: false })}
            />
          ))}
          <input type="color" value={theme.accent} onChange={(e) => set({ accent: e.target.value, photoMatch: false })} />
        </div>
      </div>
      <label>
        <input type="checkbox" checked={theme.photoMatch} onChange={(e) => set({ photoMatch: e.target.checked })} /> Photo Match —
        pick the accent from the background photo
      </label>
      <label>
        <input type="checkbox" checked={theme.textShadow} onChange={(e) => set({ textShadow: e.target.checked })} /> Soft text shadow
      </label>
    </div>
  );
};

export default ThemeSettings;
