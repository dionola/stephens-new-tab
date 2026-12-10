import React, { FC } from "react";
import { useTime } from "../../../hooks";
import { API, Config } from "../../types";

type Span = "day" | "workday" | "week" | "month" | "year";
type Data = { spans: Span[]; workStart: number; workEnd: number };
const defaultData: Data = { spans: ["day", "week", "month", "year"], workStart: 9, workEnd: 17 };

/** Fraction of the given span elapsed at `now` (0..1). Weeks start on Monday. */
export function spanProgress(span: Span, now: Date, workStart = 9, workEnd = 17): number {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  let start: Date;
  let end: Date;
  switch (span) {
    case "day":
      start = new Date(y, m, d);
      end = new Date(y, m, d + 1);
      break;
    case "workday":
      start = new Date(y, m, d, workStart);
      end = new Date(y, m, d, workEnd);
      break;
    case "week": {
      const dow = (now.getDay() + 6) % 7;
      start = new Date(y, m, d - dow);
      end = new Date(y, m, d - dow + 7);
      break;
    }
    case "month":
      start = new Date(y, m, 1);
      end = new Date(y, m + 1, 1);
      break;
    case "year":
      start = new Date(y, 0, 1);
      end = new Date(y + 1, 0, 1);
      break;
  }
  return Math.min(1, Math.max(0, (now.getTime() - start.getTime()) / (end.getTime() - start.getTime())));
}

const LABELS: Record<Span, string> = { day: "Day", workday: "Workday", week: "Week", month: "Month", year: "Year" };

const PercentClock: FC<API<Data>> = ({ data = defaultData }) => {
  const now = useTime();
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
