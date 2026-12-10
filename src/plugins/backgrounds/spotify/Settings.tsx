import { SpotifyLibrarySettings } from "../../shared/SpotifyLibrarySettings";
import React, { FC } from "react";
import { Data, defaultData } from "./SpotifyBackground";
import { API } from "../../types";

const Settings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Layout
      <select value={data.layout === "caption-left" || data.layout === "ambient" ? data.layout : "caption"} onChange={(e) => setData({ ...data, layout: e.target.value as Data["layout"] })}>
        <option value="caption">Caption with album art, centred</option>
        <option value="caption-left">Caption with album art, bottom left</option>
        <option value="ambient">Ambient (blurred artwork only)</option>
      </select>
    </label>
    <label>
      Background
      <select value={data.photo ?? "artist"} onChange={(e) => setData({ ...data, photo: e.target.value as Data["photo"] })}>
        <option value="artist">Photo of the artist (Wikimedia Commons), else blurred artwork</option>
        <option value="artwork">Blurred album artwork</option>
      </select>
    </label>
    <label>
      <input type="checkbox" checked={data.showControls} onChange={(e) => setData({ ...data, showControls: e.target.checked })} />{" "}
      Show playback controls
    </label>
    <p className="plus-hint">
      Artist photos come from the artist's Wikipedia page (looked up once per artist, cached for a month). Not every
      artist has a good one, so it falls back to Spotify's own picture of them, blurred.
    </p>
    <SpotifyLibrarySettings />
  </div>
);

export default Settings;
