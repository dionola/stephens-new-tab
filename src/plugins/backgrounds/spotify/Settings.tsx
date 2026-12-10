import React, { FC } from "react";
import { Data, defaultData } from "./SpotifyBackground";
import { API } from "../../types";

const Settings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Layout
      <select value={data.layout} onChange={(e) => setData({ ...data, layout: e.target.value as Data["layout"] })}>
        <option value="left">Artwork + info (bottom left)</option>
        <option value="centered">Centered</option>
        <option value="ambient">Ambient (blurred artwork only)</option>
      </select>
    </label>
    <label>
      <input type="checkbox" checked={data.showControls} onChange={(e) => setData({ ...data, showControls: e.target.checked })} />{" "}
      Show playback controls
    </label>
    <p className="plus-hint">Tip: "Ambient" pairs nicely with the Spotify widget in pill style.</p>
  </div>
);

export default Settings;
