import React, { FC } from "react";
import { openMusicSearch } from "../../shared/spotifyLibrary";
import { Icon } from "../../../views/shared";
import { CompanionNotice } from "../../shared/CompanionNotice";
import { formatClock } from "../../shared/format";
import { useSpotify } from "../../shared/spotify";
import { MondPlayer } from "../../shared/MondPlayer";
import { Caption } from "../../shared/Caption";
import { API } from "../../types";
import { Data, defaultData } from "./types";
import "./Spotify.sass";

export const Equalizer: FC<{ playing: boolean }> = ({ playing }) => (
  <span className={`plus-eq ${playing ? "playing" : ""}`} aria-hidden>
    <i />
    <i />
    <i />
    <i />
  </span>
);

// Deterministic pseudo-random bar animation parameters (CSS-only visualiser).
const BARS = Array.from({ length: 48 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  const centre = 1 - Math.abs(i - 14) / 48;
  return { d: 380 + Math.round(r(1) * 520), delay: -Math.round(r(2) * 900), h: (0.35 + r(3) * 0.65 * centre).toFixed(2) };
});

const Spotify: FC<API<Data>> = ({ data = defaultData }) => {
  const { data: status, error, control, progressMs } = useSpotify();
  const track = status?.track;

  if (!status && error) {
    return data.hideWhenIdle ? null : (
      <div className="SpotifyWidget plus-card">
        <CompanionNotice error={error} what="Spotify" />
      </div>
    );
  }
  if (!status) return null;

  if (!status.running || !track) {
    if (data.hideWhenIdle) return null;
    if (data.style === "caption")
      return (
        <div className="SpotifyWidget style-caption idle">
          <div className="plus-caption size-sm">
            <div className="plus-caption-kicker">
              <span>{status.running ? "Nothing playing" : "Spotify is closed"}</span>
            </div>
          </div>
        </div>
      );
    return (
      <div className={`SpotifyWidget plus-card style-${data.style} idle`}>
        <span className="plus-muted">
          <Icon name="music" /> {status.running ? "Nothing playing" : "Spotify isn't open"}
        </span>
      </div>
    );
  }
  if (data.hideWhenIdle && !status.playing) return null;

  const pct = track.durationMs ? (progressMs / track.durationMs) * 100 : 0;
  const controls = data.showControls && (
    <div className="SpotifyWidget-controls">
      <button className="plus-icon-btn" title="Previous" onClick={() => control("previous")}>
        <Icon name="skip-back" />
      </button>
      <button
        className="plus-icon-btn lg"
        title={status.playing ? "Pause" : "Play"}
        aria-label={status.playing ? "Pause" : "Play"}
        onClick={() => control("playpause")}
      >
        <Icon name={status.playing ? "pause" : "play"} />
      </button>
      <button className="plus-icon-btn" title="Next" onClick={() => control("next")}>
        <Icon name="skip-forward" />
      </button>
      <button className="plus-icon-btn" title="Search songs, artists, playlists (⌘K, then “play …”)" aria-label="Search music" onClick={openMusicSearch}>
        <Icon name="search" />
      </button>
    </div>
  );

  if (data.style === "caption") {
    return (
      <div className={`SpotifyWidget style-caption ${status.playing ? "playing" : "paused"}`}>
        {data.showArt !== false && track.artworkUrl && (
          <img className="SpotifyWidget-caption-art" src={track.artworkUrl} alt={track.album} key={track.id} />
        )}
        <Caption
          fadeKey={track.id}
          kicker={
            <>
              <Equalizer playing={status.playing} /> {status.playing ? "Now playing" : "Paused"}
            </>
          }
          aside={track.album}
          title={track.name}
          href={track.url ?? undefined}
          sub={track.artist}
          progress={data.showProgress && track.durationMs ? progressMs / track.durationMs : undefined}
          controls={
            data.showControls && (
              <>
                <button className="plus-icon-btn" aria-label="Previous" title="Previous" onClick={() => control("previous")}>
                  <Icon name="skip-back" size="1em" />
                </button>
                <button className="plus-icon-btn" aria-label={status.playing ? "Pause" : "Play"} title={status.playing ? "Pause" : "Play"} onClick={() => control("playpause")}>
                  <Icon name={status.playing ? "pause" : "play"} size="1em" />
                </button>
                <button className="plus-icon-btn" aria-label="Next" title="Next" onClick={() => control("next")}>
                  <Icon name="skip-forward" size="1em" />
                </button>
                <button className="plus-icon-btn" aria-label="Search music" title="Search songs, artists, playlists" onClick={openMusicSearch}>
                  <Icon name="search" size="1em" />
                </button>
                {data.showProgress && (
                  <span className="SpotifyWidget-caption-time">
                    {formatClock(progressMs)} / {formatClock(track.durationMs)}
                  </span>
                )}
              </>
            )
          }
        />
      </div>
    );
  }

  if (data.style === "mond") {
    return <MondPlayer hideWhenIdle={data.hideWhenIdle} />;
  }

  if (data.style === "monstercat") {
    return (
      <div className={`SpotifyWidget style-monstercat ${status.playing ? "playing" : ""}`}>
        <div className="mc-bars" aria-hidden>
          {BARS.map((b, i) => (
            <i key={i} style={{ animationDuration: `${b.d}ms`, animationDelay: `${b.delay}ms`, ["--h" as any]: b.h }} />
          ))}
        </div>
        <div className="mc-meta">
          {track.artworkUrl && <img src={track.artworkUrl} alt="" />}
          <div>
            <div className="mc-artist">{track.artist}</div>
            <div className="mc-title">{track.name}</div>
          </div>
        </div>
      </div>
    );
  }

  if (data.style === "minimal") {
    return (
      <div className="SpotifyWidget style-minimal">
        <Equalizer playing={status.playing} /> <strong>{track.name}</strong>{" "}
        <span className="plus-muted">— {track.artist}</span>
      </div>
    );
  }

  if (data.style === "pill") {
    return (
      <div className={`SpotifyWidget style-pill ${status.playing ? "playing" : ""}`}>
        {track.artworkUrl && <img className="SpotifyWidget-disc" src={track.artworkUrl} alt="" />}
        <div className="plus-grow">
          <div className="plus-ellipsis SpotifyWidget-title">{track.name}</div>
          <div className="plus-ellipsis plus-muted">{track.artist}</div>
        </div>
        {data.showControls && (
          <button className="plus-icon-btn" aria-label={status.playing ? "Pause" : "Play"} onClick={() => control("playpause")}>
            <Icon name={status.playing ? "pause" : "play"} />
          </button>
        )}
        {data.showProgress && (
          <div className="SpotifyWidget-pill-progress" style={{ width: `${pct}%` }} />
        )}
      </div>
    );
  }

  return (
    <div className="SpotifyWidget plus-card style-card">
      <div className="plus-eyebrow">
        <span>
          <Equalizer playing={status.playing} /> {status.playing ? "Now playing" : "Paused"}
        </span>
        {track.url && (
          <a href={track.url} title="Open in Spotify" className="plus-icon-btn">
            <Icon name="external-link" size="1em" />
          </a>
        )}
      </div>
      <div className="SpotifyWidget-body">
        {track.artworkUrl && <img className="SpotifyWidget-art" src={track.artworkUrl} alt={track.album} />}
        <div className="plus-grow">
          <div className="SpotifyWidget-title plus-ellipsis" title={track.name}>
            {track.name}
          </div>
          <div className="plus-ellipsis plus-muted">{track.artist}</div>
          <div className="plus-ellipsis plus-muted SpotifyWidget-album">{track.album}</div>
        </div>
      </div>
      {data.showProgress && (
        <div className="SpotifyWidget-progress">
          <div className="plus-progress">
            <div style={{ width: `${pct}%` }} />
          </div>
          <div className="SpotifyWidget-times">
            <span>{formatClock(progressMs)}</span>
            <span>{formatClock(track.durationMs)}</span>
          </div>
        </div>
      )}
      {controls}
    </div>
  );
};

export default Spotify;
