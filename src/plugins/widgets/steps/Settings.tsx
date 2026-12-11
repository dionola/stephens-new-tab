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
      Make a Personal API Key in Garmin Connect (Settings → Personal API Key), copy it, then run{" "}
      <code>npm run garmin:key</code> in Terminal. It is read-only and stays on this Mac.
    </p>
  </div>
);

export default StepsSettings;
