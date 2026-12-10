import { SpotifyLibrarySettings } from "../../shared/SpotifyLibrarySettings";
import React, { FC } from "react";
import { Data, defaultData } from "./SpotifyBackground";
import { API } from "../../types";

const Settings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Layout
      <select value={data.layout === "caption-left" || data.layout === "ambient" ? data.layout : "caption"} onChange={(e) => setData({ ...data, layout: e.target.value as Data["layout"] })}>
        <option value="caption">Centred</option>
        <option value="caption-left">Bottom left</option>
        <option value="ambient">Artwork only, no text</option>
      </select>
    </label>
    <label>
      Background
      <select value={data.photo ?? "artist"} onChange={(e) => setData({ ...data, photo: e.target.value as Data["photo"] })}>
        <option value="artist">Photo of the artist</option>
        <option value="artwork">Blurred album art</option>
      </select>
    </label>
    {(data.photo ?? "artist") === "artist" && (
      <label className="Studio-slider">
        <span>Photo blur</span>
        <input
          type="range"
          min="0"
          max="40"
          step="2"
          value={data.photoBlur ?? defaultData.photoBlur}
          onChange={(e) => setData({ ...data, photoBlur: Number(e.target.value) })}
          aria-label="Photo blur"
        />
      </label>
    )}
    <label>
      <input type="checkbox" checked={data.showControls} onChange={(e) => setData({ ...data, showControls: e.target.checked })} />{" "}
      Show playback controls
    </label>
    <p className="plus-hint">
      Real photos of whoever's playing, from Wikimedia Commons. If there isn't a good one, Spotify's own picture of
      them, blurred.
    </p>
    <SpotifyLibrarySettings />
  </div>
);

export default Settings;
