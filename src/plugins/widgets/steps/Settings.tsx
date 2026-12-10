import React, { FC } from "react";
import { API } from "../../types";
import { Data, defaultData } from "./Steps";

const StepsSettings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Style
      <select value={data.style} onChange={(e) => setData({ ...data, style: e.target.value as Data["style"] })}>
        <option value="ring">Ring + week</option>
        <option value="compact">Compact</option>
        <option value="line">Just a line of text</option>
      </select>
    </label>
    <label>
      <input type="checkbox" checked={data.showWeek} onChange={(e) => setData({ ...data, showWeek: e.target.checked })} /> Show the last 7 days
    </label>
    <p className="plus-hint">
      Connect once in Terminal with <code>npm run garmin:login</code>. Garmin has no personal API keys, so this uses the
      unofficial Garmin Connect login; only session tokens are stored, in ~/.tabliss-companion.
    </p>
  </div>
);

export default StepsSettings;
