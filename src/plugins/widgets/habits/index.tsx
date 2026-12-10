import React, { FC, useState } from "react";
import { useTime } from "../../../hooks";
import { localDateKey } from "../../shared/format";
import { API, Config } from "../../types";

type Habit = { id: string; name: string; emoji: string; done: string[] };
type Data = { habits: Habit[] };
const defaultData: Data = {
  habits: [
    { id: "h1", name: "Read", emoji: "📖", done: [] },
    { id: "h2", name: "Move", emoji: "🏃", done: [] },
    { id: "h3", name: "Kanji", emoji: "漢", done: [] },
  ],
};

/** Last N local date keys, oldest first. */
export function lastDays(now: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1 - i))));
}

/** Consecutive days completed ending today (or yesterday, if today isn't done yet). */
export function habitStreak(done: string[], now: Date): number {
  const set = new Set(done);
  let d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!set.has(localDateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(localDateKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function toggleDay(h: Habit, day: string, keep = 120): Habit {
  const done = h.done.includes(day) ? h.done.filter((d) => d !== day) : [...h.done, day];
  return { ...h, done: done.sort().slice(-keep) };
}

const Habits: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const now = useTime();
  const days = lastDays(now, 7);
  const today = days[6];
  const toggle = (id: string, day: string) => setData({ habits: data.habits.map((h) => (h.id === id ? toggleDay(h, day) : h)) });
  return (
    <div className="Habits plus-card">
      <div className="plus-eyebrow"><span>Habits</span></div>
      {data.habits.map((h) => {
        const streak = habitStreak(h.done, now);
        return (
          <div key={h.id} className="Habits-row">
            <button className={`Habits-today ${h.done.includes(today) ? "done" : ""}`} onClick={() => toggle(h.id, today)} title="Done today">
              {h.emoji}
            </button>
            <div className="plus-grow">
              <div className="Habits-name">
                {h.name} {streak > 1 && <span className="plus-muted">· {streak}🔥</span>}
              </div>
              <div className="Habits-dots">
                {days.map((d) => (
                  <i key={d} className={h.done.includes(d) ? "on" : ""} onClick={() => toggle(h.id, d)} title={d} />
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const HabitsSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const [name, setName] = useState("");
  return (
    <div className="plus-settings">
      {data.habits.map((h) => (
        <div key={h.id} className="plus-row" style={{ marginBottom: "0.4em" }}>
          <input style={{ width: "2.5em" }} value={h.emoji} onChange={(e) => setData({ habits: data.habits.map((x) => (x.id === h.id ? { ...x, emoji: e.target.value } : x)) })} />
          <input value={h.name} onChange={(e) => setData({ habits: data.habits.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)) })} />
          <a onClick={() => setData({ habits: data.habits.filter((x) => x.id !== h.id) })}>✕</a>
        </div>
      ))}
      <form
        className="plus-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) setData({ habits: [...data.habits, { id: `h${Date.now()}`, name: name.trim(), emoji: "✓", done: [] }] });
          setName("");
        }}
      >
        <input placeholder="New habit" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="button--primary">Add</button>
      </form>
    </div>
  );
};

const config: Config = {
  key: "widget/habits",
  name: "Habit Tracker",
  description: "Tick off daily habits and keep streaks going.",
  dashboardComponent: Habits,
  settingsComponent: HabitsSettings,
};
export default config;
