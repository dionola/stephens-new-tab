import React, { FC } from "react";
import { useTime } from "../../../hooks";
import { dayDiff } from "../../shared/format";
import { API, Config } from "../../types";

type Item = { title: string; date: string; emoji?: string };
type Data = { items: Item[]; showPast: boolean };
const defaultData: Data = { items: [{ title: "New Year", date: `${new Date().getFullYear() + 1}-01-01`, emoji: "🎆" }], showPast: false };

export function countdownLabel(target: Date, now: Date): { value: string; unit: string; past: boolean } {
  const days = dayDiff(now, target);
  if (days === 0) {
    const hours = Math.round((target.getTime() - now.getTime()) / 3_600_000);
    return hours > 0 ? { value: String(hours), unit: hours === 1 ? "hour" : "hours", past: false } : { value: "Today", unit: "", past: false };
  }
  const abs = Math.abs(days);
  if (abs >= 60) {
    const months = Math.round(abs / 30.44);
    return { value: String(months), unit: months === 1 ? "month" : "months", past: days < 0 };
  }
  return { value: String(abs), unit: abs === 1 ? "day" : "days", past: days < 0 };
}

const Countdown: FC<API<Data>> = ({ data = defaultData }) => {
  const now = useTime();
  const items = data.items
    .map((i) => ({ ...i, d: new Date(i.date + "T00:00") }))
    .filter((i) => !isNaN(i.d.getTime()) && (data.showPast || dayDiff(now, i.d) >= 0))
    .sort((a, b) => a.d.getTime() - b.d.getTime());
  if (!items.length) return null;
  return (
    <div className="Countdown plus-card">
      <div className="plus-eyebrow"><span>Countdowns</span></div>
      <ul className="plus-list">
        {items.map((i) => {
          const l = countdownLabel(i.d, now);
          return (
            <li key={i.title + i.date} className={l.past ? "past" : ""}>
              <span className="Countdown-emoji">{i.emoji || "📅"}</span>
              <div className="plus-grow">
                <div className="Countdown-title">{i.title}</div>
                <div className="plus-muted Countdown-date">{i.d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</div>
              </div>
              <div className="Countdown-value">
                <b>{l.value}</b> <span>{l.unit}{l.past ? " ago" : ""}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const CountdownSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const update = (i: number, patch: Partial<Item>) => setData({ ...data, items: data.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  return (
    <div className="plus-settings">
      {data.items.map((it, i) => (
        <div key={i} className="plus-row" style={{ marginBottom: "0.4em" }}>
          <input style={{ width: "2.5em" }} value={it.emoji ?? ""} placeholder="🎉" onChange={(e) => update(i, { emoji: e.target.value })} />
          <input value={it.title} placeholder="Event" onChange={(e) => update(i, { title: e.target.value })} />
          <input type="date" value={it.date} onChange={(e) => update(i, { date: e.target.value })} />
          <a onClick={() => setData({ ...data, items: data.items.filter((_, j) => j !== i) })}>✕</a>
        </div>
      ))}
      <button className="button--primary" onClick={() => setData({ ...data, items: [...data.items, { title: "", date: new Date().toLocaleDateString("en-CA") }] })}>
        Add countdown
      </button>
      <label>
        <input type="checkbox" checked={data.showPast} onChange={(e) => setData({ ...data, showPast: e.target.checked })} /> Show past events (count up)
      </label>
    </div>
  );
};

const config: Config = {
  key: "widget/countdown",
  name: "Countdowns",
  description: "Days until the things you're looking forward to.",
  dashboardComponent: Countdown,
  settingsComponent: CountdownSettings,
};
export default config;
