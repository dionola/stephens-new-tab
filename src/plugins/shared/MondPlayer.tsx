import React, { FC } from "react";
import { Icon } from "../../views/shared";
import { formatClock } from "./format";
import { useSpotify } from "./spotify";

/** Spotify player styled after the Mond Rainmeter skin. */
export const MondPlayer: FC<{ hideWhenIdle?: boolean }> = ({ hideWhenIdle = true }) => {
  const { data, control, progressMs } = useSpotify();
  const t = data?.track;
  if (!t) return hideWhenIdle ? null : <div className="MondPlayer idle">NOTHING PLAYING</div>;
  const pct = t.durationMs ? (progressMs / t.durationMs) * 100 : 0;
  return (
    <div className="MondPlayer">
      <div className="MondPlayer-bar">
        <span>{formatClock(progressMs)}</span>
        <div className="MondPlayer-track">
          <div className="MondPlayer-fill" style={{ width: `${pct}%` }} />
          <div className="MondPlayer-dot" style={{ left: `${pct}%` }} />
        </div>
        <span>-{formatClock(t.durationMs - progressMs)}</span>
      </div>
      <div className="MondPlayer-artist">{t.artist}</div>
      <div className="MondPlayer-title">{t.name}</div>
      <div className="MondPlayer-controls">
        <button aria-label="Previous" onClick={() => control("previous")}>
          <Icon name="rewind" />
        </button>
        <button aria-label={data?.playing ? "Pause" : "Play"} onClick={() => control("playpause")}>
          <Icon name={data?.playing ? "pause" : "play"} />
        </button>
        <button aria-label="Next" onClick={() => control("next")}>
          <Icon name="fast-forward" />
        </button>
      </div>
    </div>
  );
};
