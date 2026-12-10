import { companion } from "./companion";

export type SpotifyItem = {
  kind?: "track" | "album" | "artist" | "playlist";
  uri: string;
  name: string;
  sub?: string | null;
  image: string | null;
};

export type SpotifyAccount = {
  configured: boolean;
  connected: boolean;
  redirectUri: string;
  clientId: string | null;
};

export type Playlists = {
  connected: boolean;
  pins: SpotifyItem[];
  mine: SpotifyItem[];
  error: string | null;
};

const post = <T>(path: string, body: unknown) =>
  companion<T>(path, { method: "POST", body });

export const searchSpotify = (q: string, signal?: AbortSignal) =>
  companion<{ connected: boolean; results: SpotifyItem[] }>(
    `/spotify/search?q=${encodeURIComponent(q)}`,
    { signal },
  );
export const getPlaylists = () => companion<Playlists>("/spotify/playlists");
export const getAccount = () => companion<SpotifyAccount>("/spotify/account");
export const setClientId = (clientId: string | null) =>
  post<SpotifyAccount>("/spotify/account", { clientId });
export const disconnectSpotify = () =>
  post<SpotifyAccount>("/spotify/account/disconnect", {});
export const pinPlaylist = (url: string) =>
  post<SpotifyItem[]>("/spotify/pins", { url });
export const unpinPlaylist = (uri: string) =>
  post<SpotifyItem[]>("/spotify/pins/remove", { uri });
export const playUri = (uri: string) => post("/spotify/play-uri", { uri });
export const openSpotifySearch = (q: string) =>
  post("/spotify/open-search", { q });

/** Open the command bar ready to search music. */
export const openMusicSearch = () =>
  window.dispatchEvent(new CustomEvent("plus:palette", { detail: "play " }));
