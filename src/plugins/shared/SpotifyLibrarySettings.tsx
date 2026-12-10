import React, { FC, useEffect, useState } from "react";
import { Icon } from "../../views/shared";
import { companionUrl } from "./companion";
import {
  SpotifyAccount,
  SpotifyItem,
  disconnectSpotify,
  getAccount,
  getPlaylists,
  pinPlaylist,
  setClientId,
  unpinPlaylist,
} from "./spotifyLibrary";
import "./SpotifyLibrarySettings.sass";

/** Pinned playlists, and the optional Spotify account for in-tab search. */
export const SpotifyLibrarySettings: FC = () => {
  const [pins, setPins] = useState<SpotifyItem[] | null>(null);
  const [account, setAccount] = useState<SpotifyAccount | null>(null);
  const [link, setLink] = useState("");
  const [clientId, setId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  const refresh = () =>
    Promise.all([getPlaylists(), getAccount()])
      .then(([p, a]) => {
        setPins(p.pins);
        setAccount(a);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  useEffect(() => {
    refresh();
    // Pick up a sign-in finished in the other tab.
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const attempt = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (offline)
    return (
      <p className="plus-hint">
        Start the companion to search music and pin playlists.
      </p>
    );

  return (
    <div className="SpotifyLibrary">
      <h5>Playlists</h5>
      <p className="plus-hint">
        Swap with ⌘K → <code>playlist</code>, or the <Icon name="search" size="0.9em" /> button by the controls.
      </p>
      {pins?.map((p) => (
        <div className="SpotifyLibrary-pin" key={p.uri}>
          {p.image ? <img src={p.image} alt="" /> : <Icon name="list" size="1em" />}
          <span>{p.name}</span>
          <button
            className="plus-icon-btn"
            aria-label={`Unpin ${p.name}`}
            onClick={() => attempt(() => unpinPlaylist(p.uri))}
          >
            <Icon name="x" size="0.9em" />
          </button>
        </div>
      ))}
      <form
        className="SpotifyLibrary-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (link.trim()) attempt(() => pinPlaylist(link.trim()).then(() => setLink("")));
        }}
      >
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Paste a playlist, album or artist link"
          aria-label="Spotify link to pin"
        />
        <button type="submit" className="button button--primary">
          Pin
        </button>
      </form>

      {account?.connected ? (
        <>
        <h5>Spotify account</h5>
        <p className="plus-hint">
          Connected. ⌘K → <code>play …</code> finds songs, artists and albums, and lists your own playlists.{" "}
          <a href="#" onClick={(e) => (e.preventDefault(), attempt(disconnectSpotify))}>
            Disconnect
          </a>
        </p>
        </>
      ) : (
        <details className="SpotifyLibrary-connect">
          <summary>Search Spotify from here instead of the app</summary>
          <p className="plus-hint">
            Right now <code>play …</code> opens Spotify's own search. Connect your account once (free, about two
            minutes) to see results and your playlists here:
          </p>
          <ol className="plus-hint SpotifyLibrary-steps">
            <li>
              Open the{" "}
              <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer">
                Spotify developer dashboard
              </a>{" "}
              → <b>Create app</b>. Any name; tick <b>Web API</b>.
            </li>
            <li>
              Redirect URI: <code>{account?.redirectUri ?? `${companionUrl()}/spotify/callback`}</code>
            </li>
            <li>
              Copy the app's <b>Client ID</b> here:
              <form
                className="SpotifyLibrary-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  attempt(() => setClientId(clientId.trim()));
                }}
              >
                <input
                  value={clientId || account?.clientId || ""}
                  onChange={(e) => setId(e.target.value)}
                  placeholder="Client ID"
                  aria-label="Spotify Client ID"
                  spellCheck={false}
                />
                <button type="submit" className="button">
                  Save
                </button>
              </form>
            </li>
            <li>
              {account?.configured ? (
                <a
                  className="button button--primary"
                  href={`${companionUrl()}/spotify/login`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Connect Spotify
                </a>
              ) : (
                "Then connect."
              )}
            </li>
          </ol>
        </details>
      )}
      {error && <p className="plus-hint plus-error">{error}</p>}
    </div>
  );
};
