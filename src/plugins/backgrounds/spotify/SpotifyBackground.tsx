import React, { FC, useEffect, useState } from "react";
import { Icon } from "../../../views/shared";
import { Caption } from "../../shared/Caption";
import { formatClock } from "../../shared/format";
import { Track, useSpotify } from "../../shared/spotify";
import { API } from "../../types";
import { Equalizer } from "../../widgets/spotify/Spotify";
import { companion } from "../../shared/companion";
import { dominantAccent } from "../../../theme/theme";
import {
  ArtistPhoto,
  cachedArtist,
  fetchArtistPhotos,
  photoForTrack,
  storeArtist,
} from "./artist";
import "./SpotifyBackground.sass";

export type Data = {
  layout: "caption" | "caption-left" | "left" | "centered" | "ambient";
  showControls: boolean;
  /** "artist": a photo of the artist (Wikimedia Commons), falling back to the artwork. */
  photo?: "artist" | "artwork";
};

export const defaultData: Data = {
  layout: "caption",
  showControls: true,
  photo: "artist",
};

type Cache = { last?: Track };

const photoWidth = () => {
  const px = window.screen.width * Math.min(window.devicePixelRatio || 1, 2);
  return [1280, 1920, 2560].find((b) => b >= px) ?? 2560;
};

/** Look up (and cache) photos of the current artist; null while loading or if none. */
function useArtistPhoto(
  track: Track | null,
  enabled: boolean,
): { photo: ArtistPhoto | null; ready: boolean; searched: boolean } {
  const artist = track?.artist ?? null;
  const [result, setResult] = useState(() =>
    artist ? cachedArtist(artist) : null,
  );
  const [loaded, setLoaded] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !artist) return;
    const hit = cachedArtist(artist);
    if (hit) return setResult(hit);
    setResult(null);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 8000);
    fetchArtistPhotos(artist, track?.album ?? null, photoWidth(), ctrl.signal)
      .then((r) => {
        storeArtist(r);
        setResult(r);
      })
      .catch(() => {})
      .finally(() => window.clearTimeout(timer));
    return () => ctrl.abort();
  }, [enabled, artist]);

  const photo =
    enabled && track && result ? photoForTrack(result.photos, track.id) : null;

  // Only reveal once the image has downloaded, so it fades in rather than painting in.
  useEffect(() => {
    if (!photo) return;
    const img = new Image();
    img.onload = () => setLoaded(photo.src);
    img.src = photo.src;
  }, [photo?.src]);

  return { photo, ready: !!photo && loaded === photo.src, searched: !!result };
}

/** Spotify's own artist picture (via the companion), for when no wide photo exists. */
function useSpotifyArtistPicture(track: Track | null, wanted: boolean): string | null {
  const [pic, setPic] = useState<{ id: string; image: string | null } | null>(null);
  useEffect(() => {
    if (!wanted || !track || pic?.id === track.id) return;
    let alive = true;
    companion<{ image: string | null }>(`/spotify/artist?track=${encodeURIComponent(track.id)}`)
      .then((r) => alive && setPic({ id: track.id, image: r.image }))
      .catch(() => alive && setPic({ id: track.id, image: null }));
    return () => {
      alive = false;
    };
  }, [wanted, track?.id]);
  return pic && pic.id === track?.id ? pic.image : null;
}

/** Dominant colour of an image (CORS-enabled), for tinting the blurred background. */
function useDominantColour(src: string | null | undefined): string | null {
  const [colour, setColour] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return setColour(null);
    let alive = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 40;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0, 40, 40);
        if (alive) setColour(dominantAccent(ctx.getImageData(0, 0, 40, 40).data));
      } catch {}
    };
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);
  return colour;
}

const SpotifyBackground: FC<API<Data, Cache>> = ({
  data = defaultData,
  cache,
  setCache,
}) => {
  const { data: status, control, progressMs, error } = useSpotify(1500);
  const live = status?.track ?? null;

  // Remember the last track so the background stays pretty when paused/closed.
  useEffect(() => {
    if (live && live.id !== cache?.last?.id)
      setCache({ last: { ...live, progressMs: 0 } });
  }, [live?.id]);

  const track = live ?? cache?.last ?? null;
  const isLive = !!live;
  const playing = !!status?.playing && isLive;
  const art = track?.artworkUrl;
  const pct =
    isLive && track?.durationMs ? (progressMs / track.durationMs) * 100 : 0;
  const wantArtist = (data.photo ?? "artist") === "artist";
  const { photo, ready, searched } = useArtistPhoto(track, wantArtist);
  const showPhoto = !!photo && ready;
  // No wide photo: blur Spotify's artist picture (else the album art) and match its colour.
  const artistPic = useSpotifyArtistPicture(track, wantArtist && searched && !photo);
  const blurSrc = (wantArtist && !photo && artistPic) || art;
  const tint = useDominantColour(blurSrc);
  const layout = data.layout ?? "caption";

  const controls = isLive && data.showControls && (
    <>
      <button
        className="plus-icon-btn"
        aria-label="Previous"
        onClick={() => control("previous")}
      >
        <Icon name="skip-back" size="1em" />
      </button>
      <button
        className="plus-icon-btn"
        aria-label={playing ? "Pause" : "Play"}
        onClick={() => control("playpause")}
      >
        <Icon name={playing ? "pause" : "play"} size="1em" />
      </button>
      <button
        className="plus-icon-btn"
        aria-label="Next"
        onClick={() => control("next")}
      >
        <Icon name="skip-forward" size="1em" />
      </button>
    </>
  );

  const kicker = isLive ? (
    <>
      <Equalizer playing={playing} /> {playing ? "Now playing" : "Paused"}
    </>
  ) : (
    "Last played"
  );

  return (
    <div
      style={tint ? ({ ["--plus-accent" as any]: tint } as React.CSSProperties) : undefined}
      className={`SpotifyBackground fullscreen layout-${layout} ${playing ? "playing" : "paused"} ${showPhoto ? "has-photo" : ""}`}
    >
      <div
        className="SpotifyBackground-blur fullscreen"
        style={blurSrc ? { backgroundImage: `url(${blurSrc})` } : undefined}
      />
      {tint && !showPhoto && (
        <div
          className="SpotifyBackground-tint fullscreen"
          style={{ background: `radial-gradient(ellipse at 25% 75%, ${tint.replace("hsl(", "hsla(").replace(")", ", 0.4)")}, transparent 70%)` }}
        />
      )}
      {!art && <div className="SpotifyBackground-gradient fullscreen" />}
      {photo && (
        <div
          className={`fullscreen plus-backdrop SpotifyBackground-photo-wrap ${showPhoto ? "ready" : ""}`}
          key={photo.src}
        >
          <div
            className="SpotifyBackground-photo fullscreen"
            style={{ backgroundImage: `url(${photo.src})` }}
          />
        </div>
      )}
      <div className="SpotifyBackground-vignette fullscreen" />

      {(layout === "caption" || layout === "caption-left") && track && (
        <div className="SpotifyBackground-caption">
          {art && (
            <img
              className="SpotifyBackground-thumb"
              src={art}
              alt={track.album}
              key={track.id}
            />
          )}
          <Caption
            fadeKey={track.id}
            size="lg"
            kicker={kicker}
            aside={track.album}
            title={track.name}
            href={track.url ?? undefined}
            sub={track.artist}
            progress={
              isLive && track.durationMs
                ? progressMs / track.durationMs
                : undefined
            }
            controls={controls}
          />
        </div>
      )}

      {(layout === "left" || layout === "centered") && track && (
        <div className="SpotifyBackground-stage" key={track.id}>
          {art && (
            <img
              className="SpotifyBackground-art"
              src={art}
              alt={track.album}
            />
          )}
          <div className="SpotifyBackground-meta">
            <div className="SpotifyBackground-kicker">{kicker}</div>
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
            {controls && (
              <div className="SpotifyBackground-controls">{controls}</div>
            )}
          </div>
        </div>
      )}

      {showPhoto && (
        <a
          className="SpotifyBackground-credit"
          href={photo!.page}
          rel="noopener noreferrer"
          title="View on Wikimedia Commons"
        >
          Photo{photo!.credit ? ` · ${photo!.credit}` : ""}
          {photo!.license ? ` · ${photo!.license}` : ""}
        </a>
      )}

      {!track && (
        <div className="SpotifyBackground-idle">
          <Icon name="music" />{" "}
          {error
            ? "Companion offline"
            : status?.running
              ? "Nothing playing"
              : "Spotify isn't open"}
        </div>
      )}
    </div>
  );
};

export default SpotifyBackground;
