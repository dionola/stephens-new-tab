import React, { FC, useState } from "react";
import { API, Config } from "../../types";

type Pattern = { name: string; steps: [string, number][] };
export const PATTERNS: Record<string, Pattern> = {
  box: { name: "Box 4·4·4·4", steps: [["Breathe in", 4], ["Hold", 4], ["Breathe out", 4], ["Hold", 4]] },
  relax: { name: "4·7·8 relax", steps: [["Breathe in", 4], ["Hold", 7], ["Breathe out", 8]] },
  coherent: { name: "Coherent 5·5", steps: [["Breathe in", 5], ["Breathe out", 5]] },
};
type Data = { pattern: keyof typeof PATTERNS };
const defaultData: Data = { pattern: "box" };

/** Which step of the pattern is active at `t` seconds into the session. */
export function breathPhase(p: Pattern, t: number) {
  const total = p.steps.reduce((s, [, d]) => s + d, 0);
  let x = t % total;
  for (const [label, d] of p.steps) {
    if (x < d) return { label, remaining: Math.ceil(d - x), duration: d };
    x -= d;
  }
  return { label: p.steps[0][0], remaining: p.steps[0][1], duration: p.steps[0][1] };
}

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
