import React, { FC, useEffect } from "react";
import { Icon } from "../../../views/shared";
import { formatClock } from "../../shared/format";
import { Track, useSpotify } from "../../shared/spotify";
import { API } from "../../types";
import { Equalizer } from "../../widgets/spotify/Spotify";
import "./SpotifyBackground.sass";

export type Data = {
  layout: "centered" | "left" | "ambient";
  showControls: boolean;
};

export const defaultData: Data = { layout: "left", showControls: true };

type Cache = { last?: Track };

const SpotifyBackground: FC<API<Data, Cache>> = ({ data = defaultData, cache, setCache }) => {
  const { data: status, control, progressMs, error } = useSpotify(1500);
  const live = status?.track ?? null;

  // Remember the last track so the background stays pretty when paused/closed.
  useEffect(() => {
    if (live && live.id !== cache?.last?.id) setCache({ last: { ...live, progressMs: 0 } });
  }, [live?.id]);

  const track = live ?? cache?.last ?? null;
  const isLive = !!live;
  const playing = !!status?.playing && isLive;
  const art = track?.artworkUrl;
  const pct = isLive && track?.durationMs ? (progressMs / track.durationMs) * 100 : 0;

  return (
    <div className={`SpotifyBackground fullscreen layout-${data.layout} ${playing ? "playing" : "paused"}`}>
      <div className="SpotifyBackground-blur fullscreen" style={art ? { backgroundImage: `url(${art})` } : undefined} />
      {!art && <div className="SpotifyBackground-gradient fullscreen" />}
      <div className="SpotifyBackground-vignette fullscreen" />

      {data.layout !== "ambient" && track && (
        <div className="SpotifyBackground-stage" key={track.id}>
          {art && <img className="SpotifyBackground-art" src={art} alt={track.album} />}
          <div className="SpotifyBackground-meta">
            <div className="SpotifyBackground-kicker">
              {isLive ? (
                <>
                  <Equalizer playing={playing} /> {playing ? "Now playing" : "Paused"}
                </>
              ) : (
                "Last played"
              )}
            </div>
            <div className="SpotifyBackground-title">{track.name}</div>
            <div className="SpotifyBackground-artist">{track.artist}</div>
            <div className="SpotifyBackground-album">{track.album}</div>
            {isLive && (
              <div className="SpotifyBackground-progress">
                <span>{formatClock(progressMs)}</span>
                <div className="plus-progress plus-grow">
                  <div style={{ width: `${pct}%` }} />
                </div>
                <span>{formatClock(track.durationMs)}</span>
              </div>
            )}
            {isLive && data.showControls && (
              <div className="SpotifyBackground-controls">
                <button className="plus-icon-btn" aria-label="Previous" onClick={() => control("previous")}>
                  <Icon name="skip-back" />
                </button>
                <button
                  className="plus-icon-btn lg"
                  aria-label={playing ? "Pause" : "Play"}
                  onClick={() => control("playpause")}
                >
                  <Icon name={playing ? "pause" : "play"} />
                </button>
                <button className="plus-icon-btn" aria-label="Next" onClick={() => control("next")}>
                  <Icon name="skip-forward" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {!track && (
        <div className="SpotifyBackground-idle">
          <Icon name="music" /> {error ? "Companion offline" : status?.running ? "Nothing playing" : "Spotify isn't open"}
        </div>
      )}
    </div>
  );
};

export default SpotifyBackground;
