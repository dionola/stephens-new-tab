import React, { FC } from "react";
import { DebounceInput } from "../../shared";
import { API } from "../../types";
import { Cache, Data, defaultData, eligible } from "./logic";

const LetterboxdSettings: FC<API<Data, Cache>> = ({ data = defaultData, setData, cache }) => (
  <div className="plus-settings">
    <label>
      Letterboxd username
      <DebounceInput
        type="text"
        placeholder="e.g. dave"
        value={data.username}
        wait={800}
        onChange={(username) => setData({ ...data, username: username.trim() })}
      />
    </label>
    {cache && cache.user.toLowerCase() === data.username.toLowerCase() && (
      <p className="plus-hint">
        {cache.films.length} films on the watchlist · {eligible(cache.films, data).length} shown
        {cache.pending ? ` · loading details for ${cache.pending}…` : ""}
      </p>
    )}
    <label>
      Show a new film
      <select value={data.interval} onChange={(e) => setData({ ...data, interval: Number(e.target.value) })}>
        <option value={0}>Every new tab</option>
        <option value={15}>Every 15 minutes</option>
        <option value={60}>Every hour</option>
        <option value={1440}>Every day</option>
      </select>
    </label>
    <label>
      Film info
      <select value={data.info} onChange={(e) => setData({ ...data, info: e.target.value as Data["info"] })}>
        <option value="full">Full (director, runtime, rating, synopsis)</option>
        <option value="minimal">Minimal (title only)</option>
        <option value="hidden">Hidden</option>
      </select>
    </label>
    <label>
      Only films shorter than
      <select value={data.maxRuntime} onChange={(e) => setData({ ...data, maxRuntime: Number(e.target.value) })}>
        <option value={0}>Any length</option>
        <option value={90}>90 minutes</option>
        <option value={120}>2 hours</option>
        <option value={150}>2½ hours</option>
      </select>
    </label>
    <label>
      <input type="checkbox" checked={!data.requireBackdrop} onChange={(e) => setData({ ...data, requireBackdrop: !e.target.checked })} />{" "}
      Include films without a backdrop (shows the poster)
    </label>
    <label>
      <input type="checkbox" checked={data.kenBurns} onChange={(e) => setData({ ...data, kenBurns: e.target.checked })} />{" "}
      Slow zoom animation
    </label>
    <label>
      <input type="checkbox" checked={data.paused} onChange={(e) => setData({ ...data, paused: e.target.checked })} />{" "}
      Pause rotation
    </label>
    <p className="plus-hint">Your watchlist must be public. Read through the local companion server.</p>
  </div>
);

export default LetterboxdSettings;
