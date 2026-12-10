import React, { FC } from "react";
import { useCompanion } from "../../shared/companion";
import { API } from "../../types";
import { Data, Response, defaultData } from "./types";

const RemindersSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const { data: res } = useCompanion<Response>("/reminders", 0);
  const lists = res?.lists ?? [];
  return (
    <div className="plus-settings">
      <label>
        Title
        <input type="text" value={data.title} onChange={(e) => setData({ ...data, title: e.target.value })} />
      </label>
      <div>
        Lists to show {data.lists.length === 0 && <span className="plus-muted">(all)</span>}
        {lists.map((l) => (
          <label key={l.id}>
            <input
              type="checkbox"
              checked={data.lists.includes(l.name)}
              onChange={(e) =>
                setData({
                  ...data,
                  lists: e.target.checked ? [...data.lists, l.name] : data.lists.filter((n) => n !== l.name),
                })
              }
            />{" "}
            <span style={{ color: l.colour ?? undefined }}>●</span> {l.name}
          </label>
        ))}
        {!res && <p className="plus-hint">Start the companion to pick lists.</p>}
      </div>
      <label>
        Add new reminders to
        <select value={data.addTo} onChange={(e) => setData({ ...data, addTo: e.target.value })}>
          <option value="">Default list</option>
          {lists.map((l) => (
            <option key={l.id} value={l.name}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Show up to
        <input type="number" min={1} max={30} value={data.max} onChange={(e) => setData({ ...data, max: Number(e.target.value) || 6 })} />
      </label>
      {(
        [
          ["dueOnly", "Only show reminders due today or overdue"],
          ["showNotes", "Show notes"],
          ["showAdd", "Show 'New reminder' input"],
        ] as const
      ).map(([key, label]) => (
        <label key={key}>
          <input type="checkbox" checked={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.checked })} /> {label}
        </label>
      ))}
    </div>
  );
};

export default RemindersSettings;
