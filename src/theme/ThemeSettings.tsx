import React from "react";
import { db } from "../db/state";
import { useKey } from "../lib/db/react";
import { ACCENTS, CardStyle, FONTS, Theme, defaultTheme, fontStack } from "./theme";

const CARD_STYLES: { key: CardStyle; name: string }[] = [
  { key: "clear", name: "Clear" },
  { key: "glass", name: "Frosted" },
  { key: "solid", name: "Solid" },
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

const Segmented = <T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { key: T; name: string }[];
  onChange: (v: T) => void;
  label: string;
}) => (
  <div className="Studio-segmented" role="radiogroup" aria-label={label}>
    {options.map((o) => (
      <button key={o.key} role="radio" aria-checked={o.key === value} className={o.key === value ? "active" : ""} onClick={() => onChange(o.key)}>
        {o.name}
      </button>
    ))}
  </div>
);

const samePreset = (theme: Theme, p: Partial<Theme>) =>
  Object.entries({ ...defaultTheme, ...p }).every(([k, v]) => (theme as any)[k] === v);

const ThemeSettings: React.FC = () => {
  const [stored, setStored] = useKey(db, "data/plus-theme");
  const theme = { ...defaultTheme, ...(stored as Partial<Theme> | undefined) };
  const set = (patch: Partial<Theme>) => setStored({ ...theme, ...patch });

  return (
    <div className="ThemeSettings">
      <div className="Studio-presets">
        {PRESETS.map((p) => {
          const t = { ...defaultTheme, ...p.theme };
          return (
            <button
              key={p.name}
              className={`Studio-preset ${samePreset(theme, p.theme) ? "active" : ""}`}
              onClick={() => set({ ...defaultTheme, ...p.theme })}
            >
              <span className="Studio-preset-sample" style={{ fontFamily: fontStack(t.font), color: t.photoMatch ? undefined : t.accent }}>
                12:30
              </span>
              <span className="Studio-preset-name">{p.name}</span>
            </button>
          );
        })}
      </div>

      <section className="Studio-section">
        <h3>Widgets</h3>
        <Segmented label="Widget style" value={theme.cardStyle} options={CARD_STYLES} onChange={(cardStyle) => set({ cardStyle })} />
        <Segmented
          label="Corners"
          value={theme.corners}
          options={[
            { key: "round", name: "Round" },
            { key: "soft", name: "Soft" },
            { key: "square", name: "Square" },
          ]}
          onChange={(corners) => set({ corners })}
        />
        <label className="Studio-switch">
          <input type="checkbox" role="switch" checked={theme.textShadow} onChange={(e) => set({ textShadow: e.target.checked })} />
          <span>Soft text shadow</span>
        </label>
      </section>

      <section className="Studio-section">
        <h3>Font</h3>
        <div className="Studio-fonts" role="radiogroup" aria-label="Font">
          {FONTS.map((f) => (
            <button
              key={f.key}
              role="radio"
              aria-checked={f.key === theme.font}
              className={f.key === theme.font ? "active" : ""}
              style={{ fontFamily: f.stack }}
              onClick={() => set({ font: f.key })}
            >
              {f.name.replace(/\s*\(.*\)$/, "")}
            </button>
          ))}
        </div>
      </section>

      <section className="Studio-section">
        <h3>Colour</h3>
        <div className="Studio-swatches">
          {ACCENTS.map((a) => (
            <button
              key={a}
              aria-label={`Accent ${a}`}
              className={!theme.photoMatch && a === theme.accent ? "active" : ""}
              style={{ background: a }}
              onClick={() => set({ accent: a, photoMatch: false })}
            />
          ))}
          <label className="Studio-swatch-custom" title="Any colour">
            <input type="color" value={theme.accent} onChange={(e) => set({ accent: e.target.value, photoMatch: false })} />
          </label>
        </div>
        <label className="Studio-switch">
          <input type="checkbox" role="switch" checked={theme.photoMatch} onChange={(e) => set({ photoMatch: e.target.checked })} />
          <span>
            Match the photo
            <small>Take the colour from the background</small>
          </span>
        </label>
      </section>
    </div>
  );
};

export default ThemeSettings;
