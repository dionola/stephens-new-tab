import React, { FC, useEffect, useRef, useState } from "react";
import { DB } from "../../../lib";
import { cache as cacheDb, db } from "../../../db/state";
import { Icon } from "../../../views/shared";
import { useCompanion } from "../../shared/companion";
import { formatDue, localDateKey } from "../../shared/format";
import { API } from "../../types";
import { selectTodayFocus } from "../../widgets/dailyFocus/select";
import { STORY_KINDS, Story, StoryKind, loadStory, storyImages } from "./stories";
import "./Discover.sass";

export type Data = { weights: Record<StoryKind, number> };
export const defaultData: Data = {
  weights: { country: 3, art: 2, space: 1, history: 2, word: 2, kanji: 1, personal: 2 },
};
type Cache = { current?: Story; next?: Story };

const preload = (s: Story) => storyImages(s).forEach((src) => (new Image().src = src));

const Discover: FC<API<Data, Cache>> = ({ data = defaultData, cache, setCache, loader }) => {
  const weights = { ...defaultData.weights, ...data.weights };
  const [story, setStory] = useState<Story | undefined>(cache?.next ?? cache?.current);
  const booted = useRef(false);

  const advance = async (fromNext: boolean) => {
    let current = fromNext ? cache?.next : undefined;
    if (!current) {
      loader.push();
      current = await loadStory(weights).finally(loader.pop);
    }
    setStory(current);
    setCache({ current, next: undefined });
    // Prefetch the following story so the next tab opens instantly.
    loadStory(weights)
      .then((next) => {
        preload(next);
        setCache({ current, next });
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    advance(true);
  }, []);

  // Command bar: "Next background" / "Previous background"
  useEffect(() => {
    const on = () => advance(true);
    window.addEventListener("plus:background", on);
    return () => window.removeEventListener("plus:background", on);
  });

  if (!story) return <div className="Discover fullscreen loading" />;

  return (
    <div className={`Discover fullscreen kind-${story.kind}`}>
      <StoryView story={story} />
      <button className="Discover-shuffle plus-icon-btn" title="Show me something else" aria-label="Show me something else" onClick={() => advance(true)}>
        <Icon name="shuffle" size="1rem" />
      </button>
    </div>
  );
};

const Bg: FC<{ src?: string | null; className?: string }> = ({ src, className = "" }) => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (!src) return;
    const img = new Image();
    img.onload = () => setReady(true);
    img.src = src;
  }, [src]);
  return (
    <div
      className={`Discover-bg fullscreen ${className} ${ready ? "ready" : ""}`}
      style={src ? { backgroundImage: `url(${src})` } : undefined}
    />
  );
};

const Kicker: FC<{ icon: string; children: React.ReactNode }> = ({ icon, children }) => (
  <div className="Discover-kicker">
    <Icon name={icon} size="0.95em" /> {children}
  </div>
);

const Credit: FC<{ children: React.ReactNode }> = ({ children }) => <div className="Discover-credit">{children}</div>;

export const StoryView: FC<{ story: Story }> = ({ story: s }) => {
  switch (s.kind) {
    case "country":
      return (
        <>
          <Bg src={s.bg?.src} />
          <div className="Discover-shade fullscreen" />
          <div className="Discover-panel country plus-fade-in">
            <Kicker icon="globe">Country spotlight · {s.country.region}</Kicker>
            <div className="country-head">
              <img className="country-flag" src={s.flag} alt={`Flag of ${s.country.name}`} />
              <h1>{s.country.name}</h1>
            </div>
            <div className="country-stats">
              <span><b>Capital</b>{s.country.capital}</span>
              <span><b>Population</b>{s.country.population}</span>
              <span><b>Language</b>{s.country.languages}</span>
              <span><b>Currency</b>{s.country.currency}</span>
            </div>
            <div className="country-foods">
              {s.foods.map((f) => (
                <a key={f.title} className="food" href={f.url || undefined} rel="noopener noreferrer">
                  <div className="food-img" style={f.image ? { backgroundImage: `url(${f.image})` } : undefined}>
                    {!f.image && <Icon name="coffee" />}
                  </div>
                  <div className="food-name">{f.title}</div>
                  {f.extract && <div className="food-desc">{f.extract}</div>}
                </a>
              ))}
            </div>
            <div className="country-facts">
              <div className="facts-title">Did you know?</div>
              {s.facts.map((f, i) => (
                <p key={i}>{f}</p>
              ))}
            </div>
          </div>
          <img className="Discover-globe plus-fade-in" src={s.map} alt={`${s.country.name} on the globe`} />
          {s.bg && <Credit>{s.bg.title}{s.bg.artist ? ` · ${s.bg.artist}` : ""}</Credit>}
        </>
      );

    case "art":
      return (
        <>
          <Bg src={s.image} className="blurred" />
          <div className="Discover-wall fullscreen" />
          <img className="art-piece plus-fade-in" src={s.image} alt={s.title} />
          <div className="art-label plus-fade-in">
            <Kicker icon="image">Masterpiece</Kicker>
            <h1>{s.title}</h1>
            <div className="art-artist">{s.artist}</div>
            <div className="art-meta">{[s.date, s.place].filter(Boolean).join(" · ")}</div>
            {s.medium && <div className="art-medium">{s.medium}</div>}
            <a className="art-link" href={s.url} rel="noopener noreferrer">
              Art Institute of Chicago <Icon name="arrow-up-right" size="0.9em" />
            </a>
          </div>
        </>
      );

    case "space":
      return (
        <>
          <Bg src={s.image} />
          <div className="Discover-shade fullscreen" />
          <div className="Discover-panel space plus-fade-in">
            <Kicker icon="star">{s.date ? `Astronomy picture · ${s.date}` : "The night sky"}</Kicker>
            <h1>{s.title}</h1>
            {s.explanation && <p className="space-text">{s.explanation}</p>}
            <div className="plus-muted">{s.source === "commons" ? "Wikimedia Commons" : "NASA APOD"}{s.credit ? ` · © ${s.credit}` : ""}</div>
          </div>
        </>
      );

    case "history":
      return (
        <>
          <Bg src={s.bg?.src} />
          <div className="Discover-shade fullscreen" />
          <div className="Discover-panel history plus-fade-in">
            <Kicker icon="clock">
              On this day · {new Date().toLocaleDateString(undefined, { day: "numeric", month: "long" })}
            </Kicker>
            <div className="history-year">{s.year}</div>
            <p className="history-text">{s.text}</p>
            {s.page && (
              <a className="history-page" href={s.page.url} rel="noopener noreferrer">
                {s.page.image && <img src={s.page.image} alt="" />}
                <div>
                  <div className="history-page-title">{s.page.title}</div>
                  {s.page.extract && <div className="history-page-extract">{s.page.extract}</div>}
                </div>
              </a>
            )}
          </div>
          {s.bg && <Credit>{s.bg.title}</Credit>}
        </>
      );

    case "word":
      return (
        <>
          <Bg src={s.bg?.src} />
          <div className="Discover-shade fullscreen soft" />
          <div className="Discover-panel word plus-fade-in">
            <Kicker icon="book-open">Word of the day</Kicker>
            <h1 className="word-word">{s.word.word}</h1>
            <div className="word-sub">
              {s.word.ipa && <span>{s.word.ipa}</span>}
              <i>{s.word.pos}</i>
            </div>
            <p className="word-def">{s.word.definition}</p>
            {s.word.origin && <div className="word-origin">{s.word.origin}</div>}
          </div>
          {s.bg && <Credit>{s.bg.title}</Credit>}
        </>
      );

    case "kanji":
      return (
        <>
          <Bg src={s.bg?.src} />
          <div className="Discover-shade fullscreen" />
          <div className="Discover-panel kanji plus-fade-in">
            <Kicker icon="edit-3">Kanji · JLPT N5</Kicker>
            <div className="kanji-row">
              <div className="kanji-char" lang="ja">{s.kanji.k}</div>
              <div>
                <div className="kanji-meaning">{s.kanji.m}</div>
                <dl lang="ja">
                  <dt>On</dt>
                  <dd>{s.kanji.on}</dd>
                  <dt>Kun</dt>
                  <dd>{s.kanji.kun}</dd>
                </dl>
                <div className="kanji-ex">
                  <span lang="ja">{s.kanji.ex}</span> <span lang="ja" className="plus-muted">{s.kanji.exr}</span> — {s.kanji.exm}
                </div>
              </div>
            </div>
          </div>
          {s.bg && <Credit>{s.bg.title}</Credit>}
        </>
      );

    case "personal":
      return (
        <>
          <Bg src={s.bg?.src} />
          <div className="Discover-shade fullscreen" />
          <Personal />
          {s.bg && <Credit>{s.bg.title}</Credit>}
        </>
      );
  }
};

type Summary = {
  reminders?: { items?: { name: string; due: string | null }[] };
  calendar?: { events?: { title: string; start: string; allDay: boolean }[] };
  spotify?: { playing?: boolean; track?: { name: string; artist: string } | null };
};

function pomodorosToday(): number {
  for (const [, w] of DB.prefix(db, "widget/")) {
    const widget = w as { id: string; key: string } | null;
    if (widget?.key === "widget/pomodoro") {
      const c = DB.get(cacheDb, widget.id) as { today?: { date: string; count: number } } | undefined;
      if (c?.today?.date === localDateKey()) return c.today.count;
    }
  }
  return 0;
}

const Personal: FC = () => {
  const { data } = useCompanion<Summary>("/summary", 0);
  const now = new Date();
  const focus = selectTodayFocus(localDateKey(now));
  const due = (data?.reminders?.items ?? []).filter((r) => {
    const f = formatDue(r.due, now);
    return f && (f.tone === "overdue" || f.tone === "today");
  });
  const next = (data?.calendar?.events ?? []).find((e) => !e.allDay && Date.parse(e.start) > now.getTime());
  const h = now.getHours();
  const hello = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return (
    <div className="Discover-panel personal plus-fade-in">
      <Kicker icon="sun">{now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</Kicker>
      <h1>{hello}.</h1>
      <div className="personal-grid">
        <div className="tile">
          <b>Today's focus</b>
          <span>{focus ?? "Not set yet"}</span>
        </div>
        <div className="tile">
          <b>Due today</b>
          <span>{data ? `${due.length} reminder${due.length === 1 ? "" : "s"}` : "—"}</span>
          {due.slice(0, 2).map((r) => (
            <small key={r.name}>{r.name}</small>
          ))}
        </div>
        <div className="tile">
          <b>Next up</b>
          <span>{next ? next.title : "Nothing else today"}</span>
          {next && <small>{new Date(next.start).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</small>}
        </div>
        <div className="tile">
          <b>Pomodoros</b>
          <span>{pomodorosToday()} today</span>
        </div>
      </div>
    </div>
  );
};

export default Discover;
export { STORY_KINDS };
