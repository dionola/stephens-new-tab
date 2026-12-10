import React, { FC, useEffect, useState } from "react";
import { useTime } from "../../../hooks";
import { Icon } from "../../../views/shared";
import { companion } from "../../shared/companion";
import { localDateKey } from "../../shared/format";
import { API } from "../../types";
import { Data, currentFocus, defaultData, mergeRemote, setFocus, streak, toggleDone } from "./logic";
import "./DailyFocus.sass";
import { Caption } from "../../shared/Caption";

const CHEERS = ["Nice.", "Way to go!", "Great work!", "Done and dusted.", "You did it."];

const DailyFocus: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const today = localDateKey(useTime());
  const focus = currentFocus(data, today);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);

  const save = (next: Data) => {
    setData(next);
    if (data.sync) {
      companion("/state", {
        method: "PATCH",
        body: { focus: next.focus ? { text: next.focus.text, done: next.focus.done, date: next.focus.date } : null },
      }).catch(() => {});
    }
  };

  // Adopt a focus set by Claude (MCP set_focus) or another device.
  useEffect(() => {
    if (!data.sync) return;
    let alive = true;
    const pull = () =>
      companion<{ focus?: { text: string; done?: boolean; date?: string; updatedAt: number } | null }>("/state")
        .then((s) => {
          const merged = alive && mergeRemote(data, s.focus, today);
          if (merged) setData(merged);
        })
        .catch(() => {});
    pull();
    const id = setInterval(pull, 30000);
    window.addEventListener("plus:state", pull);
    return () => {
      alive = false;
      clearInterval(id);
      window.removeEventListener("plus:state", pull);
    };
  }, [data.sync, data.focus?.updatedAt, today]);

  // Suggest the most urgent reminder as a focus.
  useEffect(() => {
    if (focus || !data.suggestReminder) return;
    companion<{ items: { name: string }[] }>("/reminders")
      .then((r) => setSuggestion(r.items[0]?.name ?? null))
      .catch(() => setSuggestion(null));
  }, [!!focus, data.suggestReminder]);

  const submit = (text: string) => {
    if (!text.trim()) return;
    save(setFocus(data, text, today));
    setDraft("");
    setEditing(false);
  };

  if (!focus || editing) {
    return (
      <div className="DailyFocus">
        <h3 className="DailyFocus-prompt">{data.prompt || defaultData.prompt}</h3>
        <input
          className="DailyFocus-input"
          aria-label="Today's focus"
          autoFocus={editing}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit(draft);
            if (e.key === "Escape") setEditing(false);
          }}
        />
        {suggestion && !draft && !editing && (
          <button className="plus-btn ghost DailyFocus-suggest" onClick={() => submit(suggestion)}>
            <Icon name="corner-down-right" /> {suggestion}
          </button>
        )}
      </div>
    );
  }

  const days = streak(data, today);

  if (data.caption) {
    return (
      <div className={`DailyFocus style-caption ${focus.done ? "done" : ""}`}>
        <Caption
          fadeKey={focus.text}
          kicker={focus.done ? "Done today" : "Today's focus"}
          aside={days > 1 ? `${days}-day streak` : undefined}
          title={focus.text}
          controls={
            <>
              <button className="plus-icon-btn" aria-label={focus.done ? "Mark not done" : "Mark done"} title={focus.done ? "Mark not done" : "Mark done"} onClick={() => save(toggleDone(data))}>
                <Icon name={focus.done ? "rotate-ccw" : "check"} size="1em" />
              </button>
              <button
                className="plus-icon-btn"
                title="Edit"
                aria-label="Edit"
                onClick={() => {
                  setDraft(focus.text);
                  setEditing(true);
                }}
              >
                <Icon name="edit-2" size="1em" />
              </button>
              <button className="plus-icon-btn" title="Clear" aria-label="Clear" onClick={() => save(setFocus(data, null, today))}>
                <Icon name="x" size="1em" />
              </button>
            </>
          }
        />
      </div>
    );
  }

  return (
    <div className={`DailyFocus set ${focus.done ? "done" : ""}`}>
      <div className="DailyFocus-label">Today</div>
      <div className="DailyFocus-row">
        <button
          className={`plus-check ${focus.done ? "done" : ""}`}
          aria-label={focus.done ? "Mark not done" : "Mark done"}
          onClick={() => save(toggleDone(data))}
        />
        <span className="DailyFocus-text">{focus.text}</span>
        <span className="DailyFocus-actions">
          <button
            className="plus-icon-btn"
            title="Edit"
            onClick={() => {
              setDraft(focus.text);
              setEditing(true);
            }}
          >
            <Icon name="edit-2" />
          </button>
          <button className="plus-icon-btn" title="Clear" onClick={() => save(setFocus(data, null, today))}>
            <Icon name="x" />
          </button>
        </span>
      </div>
      {focus.done && (
        <div className="DailyFocus-cheer plus-fade-in">
          {CHEERS[focus.text.length % CHEERS.length]}
          {days > 1 && ` ${days}-day streak 🔥`}
        </div>
      )}
    </div>
  );
};

export default DailyFocus;
