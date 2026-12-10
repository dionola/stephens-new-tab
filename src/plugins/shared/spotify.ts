import { useEffect, useRef, useState } from "react";
import { companion, useCompanion } from "./companion";

export type Track = {
  id: string;
  name: string;
  artist: string;
  album: string;
  artworkUrl: string | null;
  durationMs: number;
  progressMs: number;
  url: string | null;
};

export type SpotifyStatus = {
  running: boolean;
  playing: boolean;
  track: Track | null;
  shuffling?: boolean;
  repeating?: boolean;
};

export type SpotifyAction = "playpause" | "next" | "previous" | "shuffle" | "repeat";

/** Interpolated playback position between polls. */
export function interpolateProgress(track: Track, playing: boolean, receivedAt: number, now: number) {
  if (!playing) return track.progressMs;
  return Math.min(track.durationMs, track.progressMs + Math.max(0, now - receivedAt));
}

export function useSpotify(intervalMs = 2000) {
  const state = useCompanion<SpotifyStatus>("/spotify", intervalMs);
  const receivedAt = useRef(Date.now());
  const [, force] = useState(0);
  useEffect(() => {
    receivedAt.current = Date.now();
  }, [state.data]);

  // Re-render every second while playing so the progress bar moves.
  useEffect(() => {
    if (!state.data?.playing) return;
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [state.data?.playing]);

  const control = async (action: SpotifyAction) => {
    // Optimistic play/pause for snappy UI
    if (action === "playpause" && state.data) state.setData({ ...state.data, playing: !state.data.playing });
    try {
      const next = await companion<SpotifyStatus>(`/spotify/${action}`, { method: "POST", body: {} });
      state.setData(next);
    } catch {
      state.refresh();
    }
  };

  const progressMs =
    state.data?.track ? interpolateProgress(state.data.track, state.data.playing, receivedAt.current, Date.now()) : 0;

  return { ...state, control, progressMs };
}
