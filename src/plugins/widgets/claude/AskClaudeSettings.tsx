import React, { FC } from "react";
import { API } from "../../types";
import { Data, defaultData } from "./types";

const AskClaudeSettings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Placeholder
      <input type="text" value={data.placeholder} onChange={(e) => setData({ ...data, placeholder: e.target.value })} />
    </label>
    <label>
      Model
      <select value={data.model} onChange={(e) => setData({ ...data, model: e.target.value })}>
        <option value="">Claude Code default</option>
        <option value="haiku">Haiku (fastest)</option>
        <option value="sonnet">Sonnet</option>
        <option value="opus">Opus</option>
      </select>
    </label>
    <label>
      <input type="checkbox" checked={data.includeContext} onChange={(e) => setData({ ...data, includeContext: e.target.checked })} />{" "}
      Share a dashboard snapshot (focus, reminders, calendar, now playing) with each question
    </label>
    <label>
      <input type="checkbox" checked={data.showPinned} onChange={(e) => setData({ ...data, showPinned: e.target.checked })} />{" "}
      Show messages Claude pins to the new tab
    </label>
    <p className="plus-hint">
      Runs your local <code>claude</code> CLI through the companion, so it uses your existing Claude login. Claude can use the
      new-tab tools (reminders, notes, calendar, Spotify, watchlist, focus) but nothing else on your computer.
    </p>
  </div>
);

export default AskClaudeSettings;
