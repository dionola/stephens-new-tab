import React, { FC } from "react";
import { useTime } from "../../../hooks";
import { API, Config } from "../../types";

type Zone = { label: string; tz: string };
type Data = { zones: Zone[]; hour12: boolean };
const defaultData: Data = {
  zones: [
    { label: "London", tz: "Europe/London" },
    { label: "New York", tz: "America/New_York" },
    { label: "Tokyo", tz: "Asia/Tokyo" },
  ],
  hour12: false,
};

export function zoneInfo(tz: string, now: Date, hour12: boolean) {
  const time = now.toLocaleTimeString(undefined, { timeZone: tz, hour: "numeric", minute: "2-digit", hour12 });
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hour12: false }).format(now)) % 24;
  const localDay = new Date(now.toLocaleString("en-US", { timeZone: tz })).getDate();
  const dayDelta = localDay - now.getDate();
  return { time, night: hour < 6 || hour >= 20, dayDelta: Math.sign(dayDelta) };
}

const WorldClocks: FC<API<Data>> = ({ data = defaultData }) => {
  const now = useTime("absolute");
  return (
    <div className="WorldClocks plus-card">
      {data.zones.map((z) => {
        let info;
        try {
          info = zoneInfo(z.tz, now, data.hour12);
        } catch {
          return null;
        }
        return (
          <div key={z.label + z.tz} className="WorldClocks-zone">
            <div className="WorldClocks-time">{info.time}</div>
            <div className="WorldClocks-label">
              {info.night ? "☾" : "☀"} {z.label}
              {info.dayDelta !== 0 && <span className="plus-muted">{info.dayDelta > 0 ? " +1" : " −1"}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const WorldClocksSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const zones = (Intl as any).supportedValuesOf ? ((Intl as any).supportedValuesOf("timeZone") as string[]) : [];
  return (
    <div className="plus-settings">
      {data.zones.map((z, i) => (
        <div key={i} className="plus-row" style={{ marginBottom: "0.4em" }}>
          <input value={z.label} onChange={(e) => setData({ ...data, zones: data.zones.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
          <select value={z.tz} onChange={(e) => setData({ ...data, zones: data.zones.map((x, j) => (j === i ? { ...x, tz: e.target.value } : x)) })}>
            {(zones.length ? zones : [z.tz]).map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
          <a onClick={() => setData({ ...data, zones: data.zones.filter((_, j) => j !== i) })}>✕</a>
        </div>
      ))}
      <button className="button--primary" onClick={() => setData({ ...data, zones: [...data.zones, { label: "UTC", tz: "UTC" }] })}>Add clock</button>
      <label>
        <input type="checkbox" checked={data.hour12} onChange={(e) => setData({ ...data, hour12: e.target.checked })} /> 12-hour time
      </label>
    </div>
  );
};

const config: Config = {
  key: "widget/world-clocks",
  name: "World Clocks",
  description: "Several time zones side by side.",
  dashboardComponent: WorldClocks,
  settingsComponent: WorldClocksSettings,
};
export default config;
