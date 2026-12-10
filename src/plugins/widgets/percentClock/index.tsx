import React, { FC } from "react";
import { useTime } from "../../../hooks";
import { API, Config } from "../../types";
import { spanProgress } from "../../shared/extras";

import type { Span } from "../../shared/extras";
type Data = { spans: Span[]; workStart: number; workEnd: number; minimal?: boolean };
const defaultData: Data = { spans: ["day", "week", "month", "year"], workStart: 9, workEnd: 17 };

const LABELS: Record<Span, string> = { day: "Day", workday: "Workday", week: "Week", month: "Month", year: "Year" };

const PercentClock: FC<API<Data>> = ({ data = defaultData }) => {
  const now = useTime();
  if (data.minimal)
    return (
      <div className="PercentClock minimal">
        {data.spans.map((s, i) => (
          <span key={s}>
            {i > 0 && <span className="plus-muted"> · </span>}
            {LABELS[s]} <strong>{Math.floor(spanProgress(s, now, data.workStart, data.workEnd) * 100)}%</strong>
          </span>
        ))}
      </div>
    );
  return (
    <div className="PercentClock plus-card">
      {data.spans.map((s) => {
        const p = spanProgress(s, now, data.workStart, data.workEnd);
        return (
          <div key={s} className="PercentClock-row">
            <span className="PercentClock-label">{LABELS[s]}</span>
            <div className="plus-progress plus-grow"><div style={{ width: `${p * 100}%` }} /></div>
            <span className="PercentClock-pct">{Math.floor(p * 100)}%</span>
          </div>
        );
      })}
    </div>
  );
};

const PercentClockSettings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      <input type="checkbox" checked={!!data.minimal} onChange={(e) => setData({ ...data, minimal: e.target.checked })} /> Minimal — one line of
      text, no bars
    </label>
    {(Object.keys(LABELS) as Span[]).map((s) => (
      <label key={s}>
        <input
          type="checkbox"
          checked={data.spans.includes(s)}
          onChange={(e) => setData({ ...data, spans: e.target.checked ? (Object.keys(LABELS) as Span[]).filter((x) => x === s || data.spans.includes(x)) : data.spans.filter((x) => x !== s) })}
        />{" "}
        {LABELS[s]}
      </label>
    ))}
    <label>
      Workday hours
      <span className="plus-row">
        <input type="number" min={0} max={23} value={data.workStart} onChange={(e) => setData({ ...data, workStart: Number(e.target.value) })} /> to
        <input type="number" min={1} max={24} value={data.workEnd} onChange={(e) => setData({ ...data, workEnd: Number(e.target.value) })} />
      </span>
    </label>
  </div>
);

const config: Config = {
  key: "widget/percent-clock",
  name: "Percent Clock",
  description: "How much of the day, week, month and year has passed.",
  dashboardComponent: PercentClock,
  settingsComponent: PercentClockSettings,
};
export default config;
