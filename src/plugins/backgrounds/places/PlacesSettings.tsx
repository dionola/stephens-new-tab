import React, { FC, useState } from "react";
import { API } from "../../types";
import { Data, defaultData } from "./Places";
import { TOPIC_GROUPS, topicByKey } from "./topics";

const PlacesSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const [filter, setFilter] = useState("");
  const toggle = (key: string, on: boolean) =>
    setData({ ...data, mix: undefined, topics: on ? [...data.topics, key] : data.topics.filter((k) => k !== key) });
  const q = filter.toLowerCase();
  return (
    <div className="plus-settings PlacesSettings">
      <label>
        Show a new photo
        <select value={data.interval} onChange={(e) => setData({ ...data, interval: Number(e.target.value) })}>
          <option value={0}>Every new tab</option>
          <option value={15}>Every 15 minutes</option>
          <option value={60}>Every hour</option>
          <option value={1440}>Every day</option>
        </select>
      </label>
      <label>
        <input type="checkbox" checked={data.showCredit} onChange={(e) => setData({ ...data, showCredit: e.target.checked })} /> Show photo credit
      </label>
      {data.showCredit && (
        <label>
          Credit style
          <select value={data.creditStyle ?? "corner"} onChange={(e) => setData({ ...data, creditStyle: e.target.value as Data["creditStyle"] })}>
            <option value="corner">Small, bottom right</option>
            <option value="caption">Caption, bottom left (like a film title)</option>
          </select>
        </label>
      )}
      <p className="plus-hint">
        {data.topics.length} topics selected · photos are Wikimedia Commons featured pictures (no API key).{" "}
        <a onClick={() => setData({ ...data, mix: undefined, topics: [] })}>Clear</a>
      </p>
      {data.mix?.length ? (
        <p className="plus-hint">
          Shuffled to: {data.mix.map((k) => topicByKey(k)?.name ?? k).join(", ")}.{" "}
          <a onClick={() => setData({ ...data, mix: undefined })}>Back to my topics</a> ·{" "}
          <a onClick={() => setData({ ...data, mix: undefined, topics: data.mix! })}>Keep these</a>
        </p>
      ) : null}
      <input type="search" placeholder="Filter topics…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      {TOPIC_GROUPS.map((g) => {
        const topics = g.topics.filter((t) => !q || t.name.toLowerCase().includes(q));
        if (!topics.length) return null;
        return (
          <details key={g.name} open={!!q || g.name === "Nature"}>
            <summary>
              {g.name} ({g.topics.filter((t) => data.topics.includes(t.key)).length}/{g.topics.length})
            </summary>
            <div className="PlacesSettings-grid">
              {topics.map((t) => (
                <label key={t.key}>
                  <input type="checkbox" checked={data.topics.includes(t.key)} onChange={(e) => toggle(t.key, e.target.checked)} /> {t.name}
                </label>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
};

export default PlacesSettings;
