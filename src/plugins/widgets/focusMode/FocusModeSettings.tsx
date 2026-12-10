import React, { FC, useEffect, useState } from "react";
import { DEFAULT_BLOCKLIST, useFocusMode } from "../../shared/focusMode";
import { API } from "../../types";
import { Data, PRESETS, defaultData } from "./types";

const FocusModeSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const [fm, update] = useFocusMode();
  const [list, setList] = useState(fm.blocklist.join("\n"));
  useEffect(() => setList(fm.blocklist.join("\n")), [fm.blocklist.join("\n")]);

  const saveList = () =>
    update({
      blocklist: list
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean),
    });

  return (
    <div className="plus-settings">
      <label>
        Default length
        <select value={data.minutes} onChange={(e) => setData({ ...data, minutes: Number(e.target.value) })}>
          {PRESETS.map((m) => (
            <option key={m} value={m}>
              {m ? `${m} minutes` : "Open-ended"}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input type="checkbox" checked={data.compact} onChange={(e) => setData({ ...data, compact: e.target.checked })} />{" "}
        Compact (just a button)
      </label>
      <hr />
      <label>
        <input type="checkbox" checked={fm.blockSites} onChange={(e) => update({ blockSites: e.target.checked })} />{" "}
        Site blocker during Focus Mode
      </label>
      <p className="plus-hint">
        Opening one of these sites while focusing shows a reminder page first. You can still continue — it's a nudge,
        not a lock. Works in the Firefox extension build.
      </p>
      <label>
        Blocked sites (one per line)
        <textarea rows={6} value={list} onChange={(e) => setList(e.target.value)} onBlur={saveList} />
      </label>
      <button className="button--primary" onClick={() => update({ blocklist: DEFAULT_BLOCKLIST })}>
        Reset to defaults
      </button>
    </div>
  );
};

export default FocusModeSettings;
