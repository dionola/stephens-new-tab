import React, { FC, useState } from "react";
import { API, Config } from "../../types";
import { PATTERNS, breathPhase } from "../../shared/extras";



type Data = { pattern: keyof typeof PATTERNS };
const defaultData: Data = { pattern: "box" };

const Breathe: FC<API<Data>> = ({ data = defaultData }) => {
  const p = PATTERNS[data.pattern] ?? PATTERNS.box;
  const [start, setStart] = useState<number | null>(null);
  const [, force] = useState(0);
  React.useEffect(() => {
    if (start === null) return;
    const id = setInterval(() => force((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [start]);
  const phase = start === null ? null : breathPhase(p, (Date.now() - start) / 1000);
  const scale = !phase ? 0.6 : phase.label === "Breathe in" ? 1 : phase.label === "Breathe out" ? 0.6 : undefined;
  return (
    <div className="Breathe" onClick={() => setStart(start === null ? Date.now() : null)} title={start === null ? "Start" : "Stop"}>
      <div
        className="Breathe-orb"
        style={scale !== undefined ? { transform: `scale(${scale})`, transitionDuration: `${phase?.duration ?? 1}s` } : undefined}
      />
      <div className="Breathe-label">{phase ? `${phase.label} · ${phase.remaining}` : `Breathe — ${p.name}`}</div>
    </div>
  );
};

const BreatheSettings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Pattern
      <select value={data.pattern} onChange={(e) => setData({ pattern: e.target.value as Data["pattern"] })}>
        {Object.entries(PATTERNS).map(([k, v]) => (
          <option key={k} value={k}>{v.name}</option>
        ))}
      </select>
    </label>
  </div>
);

const config: Config = {
  key: "widget/breathe",
  name: "Breathe",
  description: "A calm, guided breathing orb. Click to start.",
  dashboardComponent: Breathe,
  settingsComponent: BreatheSettings,
};
export default config;
