import React, { FC, useState } from "react";

import { API } from "../../types";
import { N5_DECK, emptyProgress, parseDeck } from "./logic";
import { Data, defaultData } from "./Srs";

const SrsSettings: FC<API<Data>> = ({ data: raw, setData }) => {
  const data = { ...defaultData, ...raw };
  const [text, setText] = useState(data.customText);
  const preview = text ? parseDeck(text, data.customName) : null;
  const learned = Object.keys(data.progress?.states ?? {}).length;

  return (
    <div className="plus-settings">
      <label>
        Deck
        <select value={data.source} onChange={(e) => setData({ ...data, source: e.target.value as Data["source"] })}>
          <option value="n5">JLPT N5 Kanji ({N5_DECK.cards.length} cards, built in)</option>
          <option value="custom">My own deck (paste CSV/TSV)</option>
          <option value="anki">Anki (via AnkiConnect)</option>
        </select>
      </label>

      {data.source !== "anki" && (
        <>
          <label>
            New cards per day
            <input type="number" min={0} max={100} value={data.newPerDay} onChange={(e) => setData({ ...data, newPerDay: Number(e.target.value) || 0 })} />
          </label>
          <label>
            Cards per new tab
            <select value={data.perTab} onChange={(e) => setData({ ...data, perTab: Number(e.target.value) })}>
              <option value={1}>1 — a quick nudge</option>
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={0}>Unlimited (full session)</option>
            </select>
          </label>
          <p className="plus-hint">
            {learned} cards seen so far.{" "}
            {learned > 0 && <a onClick={() => confirm("Reset all review progress?") && setData({ ...data, progress: emptyProgress("") })}>Reset progress</a>}
          </p>
        </>
      )}

      {data.source === "custom" && (
        <>
          <label>
            Deck name
            <input type="text" value={data.customName} onChange={(e) => setData({ ...data, customName: e.target.value })} />
          </label>
          <label>
            Cards — one per line: <code>front, back, reading, notes</code>
            <textarea
              rows={8}
              placeholder={"食べる, to eat, たべる\n飲む, to drink, のむ"}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => setData({ ...data, customText: text })}
            />
          </label>
          {preview && <p className="plus-hint">{preview.cards.length} cards parsed. Export from Anki/Quizlet as text and paste here.</p>}
        </>
      )}

      {data.source === "anki" && (
        <>
          <label>
            Anki deck name (blank = all due cards)
            <input type="text" value={data.ankiDeck} onChange={(e) => setData({ ...data, ankiDeck: e.target.value })} />
          </label>
          <p className="plus-hint">
            Needs Anki open with the AnkiConnect add-on (code 2055492159). Reviews are saved straight into Anki through the
            companion.
          </p>
        </>
      )}
    </div>
  );
};

export default SrsSettings;
