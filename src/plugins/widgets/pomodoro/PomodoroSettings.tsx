import React, { FC } from "react";
import { API } from "../../types";
import { Settings, defaultSettings } from "./logic";

const num = (label: string, key: keyof Settings, min: number, max: number) =>
  ({ label, key, min, max }) as const;

const FIELDS = [
  num("Focus (minutes)", "work", 1, 180),
  num("Short break (minutes)", "short", 1, 60),
  num("Long break (minutes)", "long", 1, 90),
  num("Long break every N sessions", "longEvery", 2, 12),
];

const TOGGLES: [keyof Settings, string][] = [
  ["autoStartBreaks", "Auto-start breaks"],
  ["autoStartWork", "Auto-start focus sessions after breaks"],
  ["blockDuringWork", "Turn on Focus Mode site blocker during focus sessions"],
  ["sound", "Play a chime when a phase ends"],
  ["notify", "Show a notification when a phase ends"],
  ["showInTitle", "Show the countdown in the tab title"],
];

const PomodoroSettings: FC<API<Settings>> = ({ data, setData }) => {
  const s = { ...defaultSettings, ...data };
  return (
    <div className="plus-settings">
      {FIELDS.map((f) => (
        <label key={f.key}>
          {f.label}
          <input
            type="number"
            min={f.min}
            max={f.max}
            value={s[f.key] as number}
            onChange={(e) => {
              const v = Math.min(f.max, Math.max(f.min, Number(e.target.value) || f.min));
              setData({ ...s, [f.key]: v });
            }}
          />
        </label>
      ))}
      {TOGGLES.map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={s[key] as boolean}
            onChange={(e) => {
              if (key === "notify" && e.target.checked && "Notification" in window && BUILD_TARGET === "web") {
                Notification.requestPermission();
              }
              setData({ ...s, [key]: e.target.checked });
            }}
          />{" "}
          {label}
        </label>
      ))}
      <p className="plus-hint">The site blocker uses the list in the Focus Mode widget (Firefox extension only).</p>
    </div>
  );
};

export default PomodoroSettings;
