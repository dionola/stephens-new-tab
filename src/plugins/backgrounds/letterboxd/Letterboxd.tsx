import React, { FC, useEffect, useRef, useState } from "react";
import { useTime } from "../../../hooks";
import Backdrop from "../../../views/shared/Backdrop";
import { Icon } from "../../../views/shared";
import { CompanionError, companion } from "../../shared/companion";
import { CompanionNotice } from "../../shared/CompanionNotice";
import { API } from "../../types";
import { Cache, Data, Film, current, defaultData, formatRuntime, mergeFilms, shouldRotate, step } from "./logic";
import "./Letterboxd.sass";

const REFRESH_MS = 6 * 60 * 60_000;

type Response = { films: Film[]; pending?: number; isPrivate?: boolean };

const Letterboxd: FC<API<Data, Cache>> = ({ data = defaultData, cache, setCache, loader }) => {
  const now = useTime("absolute").getTime();
  const [error, setError] = useState<CompanionError | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const boot = useRef(true);
  const user = data.username.trim();
  const valid = cache && user && cache.user.toLowerCase() === user.toLowerCase() ? cache : undefined;

  // Fetch / refresh the watchlist
  useEffect(() => {
    if (!user) return;
    const stale = !valid || now - valid.fetchedAt > REFRESH_MS || (valid.pending ?? 0) > 0;
    if (!stale) return;
    let alive = true;
    loader.push();
    companion<Response>(`/letterboxd/${encodeURIComponent(user)}`)
      .then((res) => {
        if (!alive) return;
        setError(null);
        const next = mergeFilms(valid, user, res.films, Date.now());
        setCache({ ...next, pending: res.pending ?? 0 });
      })
      .catch((e) => alive && setError(e))
      .finally(loader.pop);
    return () => {
      alive = false;
    };
  }, [user, valid?.fetchedAt, valid?.pending ? Math.floor(now / 10000) : 0]);

  // Rotate on each new tab (or on interval)
  useEffect(() => {
    if (!valid) return;
    const fresh = boot.current;
    boot.current = false;
    if (shouldRotate(valid, data, now, fresh)) setCache(step(valid, data, 1, now));
  }, [!!valid, Math.floor(now / 60000)]);

  const pick = valid ? current(valid, data) : null;
  const film = pick?.film;
  const image = film ? film.backdrop || film.poster : null;
  const posterOnly = film && !film.backdrop;

  // Preload the next backdrop for an instant switch
  useEffect(() => {
    if (!valid) return;
    const next = current(step(valid, data, 1, now), data)?.film;
    const src = next?.backdrop || next?.poster;
    if (src) new Image().src = src;
  }, [film?.slug]);

  const go = (delta: number) => valid && setCache(step(valid, data, delta, Date.now()));

  // Command bar: "Next background" / "Previous background"
  useEffect(() => {
    const on = (e: Event) => go((e as CustomEvent<number>).detail);
    window.addEventListener("plus:background", on);
    return () => window.removeEventListener("plus:background", on);
  });

  if (!user) {
    return (
      <div className="Letterboxd fullscreen empty">
        <div className="Letterboxd-placeholder">
          <Icon name="film" /> Add your Letterboxd username in Settings → Background
        </div>
      </div>
    );
  }

  return (
    <div className={`Letterboxd fullscreen ${data.kenBurns ? "ken-burns" : ""} ${posterOnly ? "poster-only" : ""}`}>
      <Backdrop
        key={"bg-" + film?.slug}
        className="Letterboxd-image fullscreen"
        ready={!!image && loaded === image}
        style={{ backgroundImage: image ? `url(${JSON.stringify(image)})` : undefined }}
      />
      {image && <img className="Letterboxd-loader" src={image} alt="" onLoad={() => setLoaded(image)} />}
      {posterOnly && film?.poster && loaded === image && (
        <img className="Letterboxd-poster" src={film.poster} alt={`${film.title} poster`} />
      )}
      <div className="Letterboxd-shade fullscreen" />

      {!film && error && (
        <div className="Letterboxd-placeholder plus-card">
          <CompanionNotice error={error} what="Letterboxd" />
        </div>
      )}
      {!film && !error && valid && (
        <div className="Letterboxd-placeholder">
          {valid.films.length ? "No films match your filters" : "This watchlist is empty or private"}
        </div>
      )}

      {film && data.info !== "hidden" && (
        <div className={`Letterboxd-info info-${data.info}`} key={"info-" + film.slug}>
          <div className="Letterboxd-kicker">
            <span>From your watchlist</span>
            <span className="Letterboxd-count">
              {pick!.index + 1} / {pick!.total}
            </span>
          </div>
          <a className="Letterboxd-title" href={film.link} rel="noopener noreferrer">
            {film.title}
            {film.year && <span className="Letterboxd-year">{film.year}</span>}
          </a>
          {data.info === "full" && (
            <>
              <div className="Letterboxd-meta">
                {film.directors?.length ? <span>Directed by {film.directors.join(", ")}</span> : null}
                {formatRuntime(film.runtime) && <span>{formatRuntime(film.runtime)}</span>}
                {film.rating ? (
                  <span className="Letterboxd-rating">
                    <Icon name="star" size="0.9em" /> {film.rating.toFixed(1)}
                  </span>
                ) : null}
              </div>
              {film.tagline && <div className="Letterboxd-tagline">{film.tagline}</div>}
              {film.synopsis && <p className="Letterboxd-synopsis">{film.synopsis}</p>}
              {film.genres?.length ? (
                <div className="Letterboxd-genres">
                  {film.genres.map((g) => (
                    <span key={g} className="plus-chip">
                      {g}
                    </span>
                  ))}
                </div>
              ) : null}
            </>
          )}
          <div className="Letterboxd-controls">
            <button className="plus-icon-btn" aria-label="Previous film" onClick={() => go(-1)}>
              <Icon name="arrow-left" />
            </button>
            <button className="plus-icon-btn" aria-label="Next film" onClick={() => go(1)}>
              <Icon name="arrow-right" />
            </button>
            <a className="plus-btn" href={film.link} rel="noopener noreferrer">
              Letterboxd
            </a>
            <a
              className="plus-btn ghost"
              href={`https://www.justwatch.com/us/search?q=${encodeURIComponent(film.title)}`}
              rel="noopener noreferrer"
            >
              <Icon name="tv" size="1em" /> Where to watch
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default Letterboxd;
