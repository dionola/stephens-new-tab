import React, { FC, useEffect, useMemo, useState } from "react";
import { useKeyPress, useTime } from "../../../hooks";
import { companion } from "../../shared/companion";
import { CompanionNotice } from "../../shared/CompanionNotice";
import { CompanionError } from "../../shared/companion";
import { localDateKey } from "../../shared/format";
import { API } from "../../types";
import { Card, Deck, Grade, N5_DECK, Progress, counts, emptyProgress, newState, nextCard, parseDeck, previewLabel, review } from "./logic";
import "./Srs.sass";

export type Data = {
  source: "n5" | "custom" | "anki";
  customName: string;
  customText: string;
  newPerDay: number;
  perTab: number; // 0 = keep going
  ankiDeck: string;
  progress?: Progress;
};

export const defaultData: Data = {
  source: "n5",
  customName: "My deck",
  customText: "",
  newPerDay: 8,
  perTab: 3,
  ankiDeck: "",
};

const GRADES: { key: Grade; label: string; ease: number }[] = [
  { key: "again", label: "Again", ease: 1 },
  { key: "hard", label: "Hard", ease: 2 },
  { key: "good", label: "Good", ease: 3 },
  { key: "easy", label: "Easy", ease: 4 },
];

const Srs: FC<API<Data>> = ({ data: raw, setData }) => {
  const data = { ...defaultData, ...raw };
  if (data.source === "anki") return <AnkiReview data={data} />;
  return <LocalReview data={data} setData={setData} />;
};

const LocalReview: FC<{ data: Data; setData: (d: Data) => void }> = ({ data, setData }) => {
  const nowDate = useTime("absolute");
  const today = localDateKey(nowDate);
  const deck: Deck = useMemo(
    () => (data.source === "custom" && data.customText ? parseDeck(data.customText, data.customName) : N5_DECK),
    [data.source, data.customText, data.customName],
  );
  const progress = data.progress ?? emptyProgress(today);
  const [revealed, setRevealed] = useState(false);
  const [doneThisTab, setDoneThisTab] = useState(0);
  // Freeze "now" per card so the card doesn't change under the user mid-review.
  const [now, setNow] = useState(Date.now());
  const next = nextCard(deck, progress, now, today, data.newPerDay);
  const c = counts(deck, progress, now, today, data.newPerDay);
  const finishedTab = data.perTab > 0 && doneThisTab >= data.perTab;

  // When idle, pick up newly-due cards every minute.
  useEffect(() => {
    if (!next) setNow(Date.now());
  }, [Math.floor(nowDate.getTime() / 60000)]);

  const grade = (g: Grade) => {
    if (!next || !revealed) return;
    setData({ ...data, progress: review(progress, next.card, g, Date.now(), today, next.isNew) });
    setRevealed(false);
    setDoneThisTab((n) => n + 1);
    setNow(Date.now());
  };

  useKeyPress(() => !revealed && next && !finishedTab && setRevealed(true), [" "], true);
  useKeyPress(() => grade("again"), ["1"], true);
  useKeyPress(() => grade("hard"), ["2"], true);
  useKeyPress(() => grade("good"), ["3"], true);
  useKeyPress(() => grade("easy"), ["4"], true);

  const header = (
    <div className="plus-eyebrow">
      <span>{deck.name}</span>
      <span className="Srs-counts" title="New · Learning · Due">
        <b className="new">{c.new}</b>
        <b className="learn">{c.learning}</b>
        <b className="due">{c.due}</b>
      </span>
    </div>
  );

  if (!next || finishedTab) {
    const reviewed = progress.reviewedToday.date === today ? progress.reviewedToday.count : 0;
    return (
      <div className="Srs plus-card">
        {header}
        <div className="Srs-done">
          {finishedTab && next ? (
            <>
              <div>Nice — {doneThisTab} reviewed.</div>
              <button className="plus-btn" onClick={() => setDoneThisTab(0)}>
                Keep going ({c.due + c.learning + c.new} left)
              </button>
            </>
          ) : (
            <>
              <div className="Srs-done-title">All caught up ✨</div>
              <div className="plus-muted">
                {reviewed} reviewed today
                {c.nextDue ? ` · next review ${relTime(c.nextDue - now)}` : ""}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="Srs plus-card">
      {header}
      <CardFace card={next.card} revealed={revealed} isNew={next.isNew} />
      {!revealed ? (
        <button className="plus-btn Srs-reveal" onClick={() => setRevealed(true)}>
          Show answer <kbd>space</kbd>
        </button>
      ) : (
        <div className="Srs-grades">
          {GRADES.map((g, i) => (
            <button key={g.key} className={`plus-btn Srs-grade ${g.key}`} onClick={() => grade(g.key)}>
              <span>{g.label}</span>
              <small>{previewLabel(progress.states[next.card.id] ?? newState(now), g.key, now)}</small>
              <kbd>{i + 1}</kbd>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const relTime = (ms: number) => {
  const m = Math.round(ms / 60000);
  if (m < 60) return `in ${Math.max(1, m)}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `in ${h}h`;
  return `in ${Math.round(h / 24)}d`;
};

const isCjk = (s: string) => /^[　-鿿＀-￯]{1,4}$/.test(s.trim());

const CardFace: FC<{ card: Card; revealed: boolean; isNew: boolean }> = ({ card, revealed, isNew }) => (
  <div className={`Srs-card ${revealed ? "revealed" : ""}`}>
    {isNew && <span className="plus-chip Srs-new">new</span>}
    <div className={`Srs-front ${isCjk(card.front) ? "cjk" : ""}`} lang={isCjk(card.front) ? "ja" : undefined}>
      {card.front}
    </div>
    {revealed && (
      <div className="Srs-back plus-fade-in">
        <div className="Srs-meaning">{card.back}</div>
        {card.reading && <div className="Srs-reading" lang="ja">{card.reading}</div>}
        {card.extra && <div className="Srs-extra" lang="ja">{card.extra}</div>}
      </div>
    )}
  </div>
);

// ── Anki (via AnkiConnect through the companion) ──────────────────────────
type AnkiCard = { cardId: number; question: string; answer: string; deckName: string };

/** Strip Anki HTML to readable text (no HTML is ever injected into the page). */
export function ankiText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>|<\/div>|<\/p>/gi, "\n")
    .replace(/<hr[^>]*>/gi, "\n—\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const AnkiReview: FC<{ data: Data }> = ({ data }) => {
  const [cards, setCards] = useState<AnkiCard[] | null>(null);
  const [error, setError] = useState<CompanionError | null>(null);
  const [revealed, setRevealed] = useState(false);
  const anki = <T,>(action: string, params?: object) => companion<T>("/anki", { method: "POST", body: { action, params } });

  const load = async () => {
    try {
      const q = `is:due${data.ankiDeck ? ` "deck:${data.ankiDeck}"` : ""}`;
      const ids = await anki<number[]>("findCards", { query: q });
      const info = ids.length ? await anki<AnkiCard[]>("cardsInfo", { cards: ids.slice(0, 20) }) : [];
      setCards(info);
      setError(null);
    } catch (e) {
      setError(e as CompanionError);
    }
  };
  useEffect(() => {
    load();
  }, [data.ankiDeck]);

  const card = cards?.[0];
  const answer = async (ease: number) => {
    if (!card) return;
    setRevealed(false);
    setCards((cs) => (cs ? cs.slice(1) : cs));
    await anki("answerCards", { answers: [{ cardId: card.cardId, ease }] }).catch(() => {});
    if (cards && cards.length <= 1) load();
  };

  return (
    <div className="Srs plus-card">
      <div className="plus-eyebrow">
        <span>Anki{data.ankiDeck ? ` · ${data.ankiDeck}` : ""}</span>
        {cards && <span className="plus-muted">{cards.length} due</span>}
      </div>
      {error && <CompanionNotice error={error} what="Anki" />}
      {cards && !card && <div className="Srs-done"><div className="Srs-done-title">All caught up ✨</div></div>}
      {card && (
        <>
          <div className="Srs-card">
            <div className={`Srs-front ${isCjk(ankiText(card.question)) ? "cjk" : ""}`}>{ankiText(card.question)}</div>
            {revealed && (
              <div className="Srs-back plus-fade-in">
                <div className="Srs-extra">{ankiText(card.answer).split("\n—\n").pop()}</div>
              </div>
            )}
          </div>
          {!revealed ? (
            <button className="plus-btn Srs-reveal" onClick={() => setRevealed(true)}>
              Show answer
            </button>
          ) : (
            <div className="Srs-grades">
              {GRADES.map((g) => (
                <button key={g.key} className={`plus-btn Srs-grade ${g.key}`} onClick={() => answer(g.ease)}>
                  <span>{g.label}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Srs;
