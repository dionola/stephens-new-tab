import React, { FC, useEffect } from "react";
import { RotatingCache, useRotatingCache } from "../../../hooks";
import Backdrop from "../../../views/shared/Backdrop";
import { Icon } from "../../../views/shared";
import { shuffle } from "../letterboxd/logic";
import { API } from "../../types";
import { Photo, cleanArtist, fetchPhotos, shortCaption } from "./api";
import { Caption } from "../../shared/Caption";
import { ALL_TOPICS, topicByKey } from "./topics";
import "./Places.sass";

export type Data = {
  topics: string[];
  interval: number; // minutes, 0 = every new tab
  paused: boolean;
  showCredit: boolean;
  /** Topics picked by Shuffle, shown instead of yours until you change them. */
  mix?: string[];
  /** "corner": small credit bottom right; "caption": film-style caption bottom left. */
  creditStyle?: "corner" | "caption";
};

export const defaultData: Data = {
  topics: ["mountains", "japan", "architecture", "cities-at-night", "iceland", "old-towns"],
  interval: 0,
  paused: false,
  showCredit: true,
};

/** Pick a Commons thumbnail width bucket for this screen. */
export function imageWidth(screenWidth = window.screen.width, dpr = window.devicePixelRatio || 1): number {
  const px = screenWidth * Math.min(dpr, 2);
  return [1280, 1920, 2560, 3840].find((b) => b >= px) ?? 3840;
}

const Places: FC<API<Data, RotatingCache<Photo>>> = ({ data = defaultData, cache, setCache, setData, loader }) => {
  const topics = data.mix?.length ? data.mix : data.topics.length ? data.topics : defaultData.topics;

  const photo = useRotatingCache(
    async () => {
      loader.push();
      try {
        // Mix three random topics per batch for variety.
        const picks = shuffle(topics).slice(0, 3);
        const batches = await Promise.all(
          picks.map((key) => {
            const topic = topicByKey(key) ?? ALL_TOPICS[0];
            return fetchPhotos(topic.query, topic.name, imageWidth(), topic.subject).catch(() => [] as Photo[]);
          }),
        );
        return shuffle(batches.flat()).slice(0, 24);
      } finally {
        loader.pop();
      }
    },
    { cache, setCache },
    data.paused ? Number.MAX_SAFE_INTEGER : data.interval * 60_000,
    [topics.join(",")],
  );

  // Preload the next image
  useEffect(() => {
    const next = cache?.items[cache.cursor + 1];
    if (next) new Image().src = next.src;
  }, [cache?.cursor]);

  const go = (delta: number) =>
    cache && cache.items[cache.cursor + delta]
      ? () => setCache({ ...cache, cursor: cache.cursor + delta, rotated: Date.now() })
      : undefined;

  // Command bar: "Next background" / "Previous background"
  useEffect(() => {
    const on = (e: Event) => go((e as CustomEvent<number>).detail)?.();
    window.addEventListener("plus:background", on);
    return () => window.removeEventListener("plus:background", on);
  });

  return (
    <div className="Places fullscreen">
      <Backdrop
        key={photo?.id}
        className="Places-image fullscreen"
        ready={!!photo}
        style={{ backgroundImage: photo ? `url(${photo.src})` : undefined }}
      />
      {photo && data.showCredit && data.creditStyle === "caption" && (
        <div className="Places-caption">
          <Caption
            fadeKey={photo.id}
            kicker={photo.topic}
            aside={photo.license}
            title={shortCaption(photo.title)}
            href={photo.page}
            sub={photo.artist ? `Photo · ${cleanArtist(photo.artist)}` : undefined}
            controls={
              <>
                <button className="plus-icon-btn" aria-label="Previous photo" disabled={!go(-1)} onClick={go(-1)}>
                  <Icon name="arrow-left" size="1em" />
                </button>
                <button className="plus-icon-btn" aria-label={data.paused ? "Resume" : "Pause"} onClick={() => setData({ ...data, paused: !data.paused })}>
                  <Icon name={data.paused ? "play" : "pause"} size="1em" />
                </button>
                <button className="plus-icon-btn" aria-label="Next photo" disabled={!go(1)} onClick={go(1)}>
                  <Icon name="arrow-right" size="1em" />
                </button>
              </>
            }
          />
        </div>
      )}
      {photo && data.showCredit && data.creditStyle !== "caption" && (
        <div className="Places-credit">
          <div className="Places-controls">
            <button className="plus-icon-btn" aria-label="Previous photo" disabled={!go(-1)} onClick={go(-1)}>
              <Icon name="arrow-left" size="1em" />
            </button>
            <button className="plus-icon-btn" aria-label={data.paused ? "Resume" : "Pause"} onClick={() => setData({ ...data, paused: !data.paused })}>
              <Icon name={data.paused ? "play" : "pause"} size="1em" />
            </button>
            <button className="plus-icon-btn" aria-label="Next photo" disabled={!go(1)} onClick={go(1)}>
              <Icon name="arrow-right" size="1em" />
            </button>
          </div>
          <a className="Places-title" href={photo.page} rel="noopener noreferrer" title="View on Wikimedia Commons">
            {photo.title}
          </a>
          <div className="Places-meta">
            <span className="plus-chip">{photo.topic}</span>
            {photo.artist && <span>{cleanArtist(photo.artist)}</span>}
            {photo.license && <span>{photo.license}</span>}
          </div>
        </div>
      )}
    </div>
  );
};

export default Places;
