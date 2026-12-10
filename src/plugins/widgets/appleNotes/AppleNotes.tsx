import React, { FC, useEffect, useRef, useState } from "react";
import { Icon } from "../../../views/shared";
import { streamClaude } from "../../shared/claude";
import { companion, useCompanion } from "../../shared/companion";
import { CompanionNotice } from "../../shared/CompanionNotice";
import { timeAgo } from "../../shared/format";
import { Markdown } from "../../shared/Markdown";
import { API } from "../../types";
import { Data, Note, Response, defaultData } from "./types";
import "./AppleNotes.sass";

const AppleNotes: FC<API<Data>> = ({ data = defaultData }) => {
  const query = new URLSearchParams();
  if (data.folder) query.set("folder", data.folder);
  const { data: res, error, refresh } = useCompanion<Response>(`/notes?${query}`, 120_000);
  const [capture, setCapture] = useState("");
  const [saved, setSaved] = useState(false);
  const [ai, setAi] = useState<{ id: string; text: string; busy: boolean } | null>(null);
  const abort = useRef<AbortController>();
  useEffect(() => () => abort.current?.abort(), []);

  const open = (n: Note) => companion("/notes/open", { method: "POST", body: { id: n.id } }).catch(() => {});

  const summarise = async (n: Note) => {
    if (ai?.id === n.id) return setAi(null);
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    setAi({ id: n.id, text: "", busy: true });
    try {
      const full = await companion<{ body: string }>(`/notes/read?id=${encodeURIComponent(n.id)}`);
      let text = "";
      await streamClaude(
        {
          prompt: `Summarise this Apple Note in at most 3 short bullet points, then suggest one next action if relevant.\n\nTitle: ${n.title}\n\n${full.body.slice(0, 12000)}`,
          includeContext: false,
        },
        (ev) => {
          if (ev.type === "text") setAi({ id: n.id, text: (text += ev.text), busy: true });
          if (ev.type === "error") setAi({ id: n.id, text: ev.message, busy: false });
        },
        ac.signal,
      );
      setAi((a) => (a && a.id === n.id ? { ...a, busy: false } : a));
    } catch (e) {
      setAi({ id: n.id, text: (e as Error).message, busy: false });
    }
  };

  const save = async () => {
    const text = capture.trim();
    if (!text) return;
    const [title, ...rest] = text.split("\n");
    setCapture("");
    try {
      await companion("/notes", { method: "POST", body: { title, body: rest.join("\n") } });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      refresh();
    } catch {
      setCapture(text);
    }
  };

  let notes = res?.notes ?? [];
  if (data.mode === "pinned") {
    notes = notes.filter((n) => (data.pinnedId ? n.id === data.pinnedId : n.title === data.pinnedTitle)).slice(0, 1);
  } else {
    notes = notes.slice(0, data.max);
  }

  return (
    <div className={`AppleNotesWidget plus-card mode-${data.mode}`}>
      <div className="plus-eyebrow">
        <span>{data.mode === "pinned" ? "Pinned note" : data.folder || "Notes"}</span>
      </div>
      {error && !res && <CompanionNotice error={error} what="Notes" />}
      {res && !notes.length && (
        <div className="plus-empty">{data.mode === "pinned" ? "Pick a note in settings" : "No notes"}</div>
      )}
      <ul className="plus-list">
        {notes.map((n) => (
          <li key={n.id} className="AppleNotesWidget-note">
            <div className="plus-grow">
              <div className="plus-row">
                <button className="AppleNotesWidget-title plus-grow plus-ellipsis" onClick={() => open(n)} title="Open in Notes">
                  {n.locked && <Icon name="lock" size="0.8em" />} {n.title}
                </button>
                <span className="plus-muted AppleNotesWidget-time">{timeAgo(n.modified)}</span>
                {!n.locked && (
                  <button
                    className={`plus-icon-btn ${ai?.id === n.id ? "active" : ""}`}
                    title="Summarise with Claude"
                    aria-label={`Summarise ${n.title} with Claude`}
                    onClick={() => summarise(n)}
                  >
                    <Icon name="zap" size="0.9em" />
                  </button>
                )}
              </div>
              {data.showSnippets && n.snippet && (
                <div className={`AppleNotesWidget-snippet ${data.mode === "pinned" ? "full" : ""}`}>{n.snippet}</div>
              )}
              {ai?.id === n.id && (
                <div className="AppleNotesWidget-ai plus-fade-in">
                  {ai.text ? <Markdown text={ai.text} /> : <span className="plus-muted">Claude is reading…</span>}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      {data.showCapture && res && (
        <div className="AppleNotesWidget-capture">
          <textarea
            className="plus-input"
            rows={1}
            placeholder={saved ? "Saved to Notes ✓" : "Quick note… (⌘↩ to save)"}
            aria-label="Quick note"
            value={capture}
            onChange={(e) => setCapture(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
            }}
          />
        </div>
      )}
    </div>
  );
};

export default AppleNotes;
