import React, { FC } from "react";
import { API } from "../../types";
import { Data, defaultData } from "./logic";

const DailyFocusSettings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      <input type="checkbox" checked={!!data.caption} onChange={(e) => setData({ ...data, caption: e.target.checked })} /> Show as a caption (big serif
      title, like the Letterboxd film card)
    </label>
    <label>
      Prompt
      <input
        type="text"
        value={data.prompt}
        onChange={(e) => setData({ ...data, prompt: e.target.value })}
      />
    </label>
    <label>
      <input
        type="checkbox"
        checked={data.suggestReminder}
        onChange={(e) => setData({ ...data, suggestReminder: e.target.checked })}
      />{" "}
      Suggest my top Apple Reminder
    </label>
    <label>
      <input
        type="checkbox"
        checked={data.sync}
        onChange={(e) => setData({ ...data, sync: e.target.checked })}
      />{" "}
      Sync with companion (lets Claude read and set your focus)
    </label>
    <p className="plus-hint">Tip: place this widget in the middle centre for the Momentum look.</p>
  </div>
);

export default DailyFocusSettings;
