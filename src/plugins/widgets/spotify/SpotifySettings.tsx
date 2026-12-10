import { SpotifyLibrarySettings } from "../../shared/SpotifyLibrarySettings";
import React, { FC } from "react";
import { API } from "../../types";
import { Data, defaultData } from "./types";

const SpotifySettings: FC<API<Data>> = ({ data = defaultData, setData }) => (
  <div className="plus-settings">
    <label>
      Style
      <select value={data.style} onChange={(e) => setData({ ...data, style: e.target.value as Data["style"] })}>
        <option value="caption">Caption (like the Letterboxd film title)</option>
        <option value="card">Card</option>
        <option value="pill">Pill (compact)</option>
        <option value="minimal">Minimal text</option>
        <option value="mond">Mond (Rainmeter)</option>
        <option value="monstercat">Monstercat visualizer (Rainmeter)</option>
      </select>
    </label>
    {(
      [
        ["hideWhenIdle", "Hide when nothing is playing"],
        ["showControls", "Show playback controls"],
        ["showProgress", "Show progress bar"],
      ] as const
    ).map(([key, label]) => (
      <label key={key}>
        <input type="checkbox" checked={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.checked })} />{" "}
        {label}
      </label>
    ))}
    {data.style === "caption" && (
      <label>
        <input type="checkbox" checked={data.showArt !== false} onChange={(e) => setData({ ...data, showArt: e.target.checked })} /> Show
        album art
      </label>
    )}
    <p className="plus-hint">
      Reads the Spotify desktop app locally through the companion — no Spotify login needed. Want it bigger? Use the
      "Spotify Now Playing" background instead.
    </p>
    <SpotifyLibrarySettings />
  </div>
);

export default SpotifySettings;
