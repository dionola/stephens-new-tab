import React, { FC } from "react";
import { useCompanion } from "../../shared/companion";
import { API } from "../../types";
import { CalEvent, Data, defaultData } from "./types";

const CalendarSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const { data: res } = useCompanion<{ events: CalEvent[] }>("/calendar", 0);
  const calendars = [...new Set((res?.events ?? []).map((e) => e.calendar))];
  return (
    <div className="plus-settings">
      <label>
        Style
        <select value={data.style ?? "list"} onChange={(e) => setData({ ...data, style: e.target.value as Data["style"] })}>
          <option value="list">List</option>
          <option value="caption">Caption — just the next event, like a film title</option>
        </select>
      </label>
      <label>
        <input type="checkbox" checked={data.showTomorrow} onChange={(e) => setData({ ...data, showTomorrow: e.target.checked })} /> Show tomorrow
      </label>
      <label>
        <input type="checkbox" checked={data.hidePast} onChange={(e) => setData({ ...data, hidePast: e.target.checked })} /> Hide finished events
      </label>
      <label>
        Max events
        <input type="number" min={1} max={30} value={data.max} onChange={(e) => setData({ ...data, max: Number(e.target.value) || 8 })} />
      </label>
      {calendars.length > 0 && <div>Calendars</div>}
      {calendars.map((c) => (
        <label key={c}>
          <input
            type="checkbox"
            checked={!(data.hidden ?? []).includes(c)}
            onChange={(e) => setData({ ...data, hidden: e.target.checked ? (data.hidden ?? []).filter((h) => h !== c) : [...(data.hidden ?? []), c] })}
          />{" "}
          {c}
        </label>
      ))}
      <p className="plus-hint">Any account added to macOS Calendar (iCloud, Google, Outlook/Exchange) shows up here.</p>
    </div>
  );
};

export default CalendarSettings;
