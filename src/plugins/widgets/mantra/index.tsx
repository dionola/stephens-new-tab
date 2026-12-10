import React, { FC, useState } from "react";
import { useTime } from "../../../hooks";
import { Icon } from "../../../views/shared";
import { localDateKey, seededIndex } from "../../shared/format";
import { API, Config } from "../../types";
import { DEFAULT_MANTRAS, mantraList } from "../../shared/extras";

type Data = { custom: string; includeDefaults: boolean; every: "tab" | "hour" | "day" };
const defaultData: Data = { custom: "", includeDefaults: true, every: "day" };

const Mantra: FC<API<Data>> = ({ data = defaultData }) => {
  const now = useTime();
  const list = mantraList(data);
  const seed = data.every === "day" ? localDateKey(now) : data.every === "hour" ? `${localDateKey(now)}-${now.getHours()}` : "";
  const [offset, setOffset] = useState(() => (data.every === "tab" ? Math.floor(Math.random() * list.length) : 0));
  const idx = (seededIndex(seed, list.length) + offset) % list.length;
  return (
    <div className="Mantra">
      <span className="Mantra-text">{list[idx]}</span>
      <button className="plus-icon-btn Mantra-skip" title="Another one" onClick={() => setOffset(offset + 1)}>
        <Icon name="refresh-cw" size="0.7em" />
      </button>
    </div>
  );
};

const MantraSettings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Change
      <select value={data.every} onChange={(e) => setData({ ...data, every: e.target.value as Data["every"] })}>
        <option value="tab">Every new tab</option>
        <option value="hour">Every hour</option>
        <option value="day">Every day</option>
      </select>
    </label>
    <label>
      Your mantras (one per line)
      <textarea rows={5} value={data.custom} onChange={(e) => setData({ ...data, custom: e.target.value })} />
    </label>
    <label>
      <input type="checkbox" checked={data.includeDefaults} onChange={(e) => setData({ ...data, includeDefaults: e.target.checked })} /> Include built-in mantras
    </label>
  </div>
);

const config: Config = {
  key: "widget/mantra",
  name: "Mantra",
  description: "A short daily mantra. Add your own.",
  dashboardComponent: Mantra,
  settingsComponent: MantraSettings,
};
export default config;
