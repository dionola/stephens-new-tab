import React, { FC, useEffect, useRef, useState } from "react";
import { Icon } from "../../../views/shared";
import { streamClaude } from "../../shared/claude";
import { companion, useCompanion } from "../../shared/companion";
import { Markdown } from "../../shared/Markdown";
import { API } from "../../types";
import { Cache, Data, Message, defaultData, toolLabel } from "./types";
import "./AskClaude.sass";

const SUGGESTIONS = ["What's on today?", "Pick a film under 2 hours", "Summarise my reminders"];

const AskClaude: FC<API<Data, Cache>> = ({ data = defaultData, cache, setCache }) => {
  const convo: Cache = cache ?? { sessionId: null, messages: [] };
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<Message | null>(null);
  const [open, setOpen] = useState(convo.messages.length > 0);
  const abort = useRef<AbortController>();
  const scroller = useRef<HTMLDivElement>(null);
  const { data: state, setData: setState } = useCompanion<{ message?: { text: string; updatedAt: number } | null }>(
    data.showPinned ? "/state" : null,
    30_000,
  );

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [live?.text, convo.messages.length]);

  const send = async (prompt: string) => {
    prompt = prompt.trim();
    if (!prompt || busy) return;
    setDraft("");
    setOpen(true);
    setBusy(true);
    const messages: Message[] = [...convo.messages, { role: "user", text: prompt }];
    setCache({ ...convo, messages });
    const reply: Message = { role: "assistant", text: "", tools: [] };
    setLive({ ...reply });
    let sessionId = convo.sessionId;
    const ac = new AbortController();
    abort.current = ac;
    try {
      await streamClaude(
        { prompt, sessionId, includeContext: data.includeContext, model: data.model || undefined },
        (ev) => {
          if (ev.type === "session" && ev.sessionId) sessionId = ev.sessionId;
          if (ev.type === "text") reply.text += ev.text;
          if (ev.type === "tool") reply.tools = [...(reply.tools ?? []), ev.name];
          if (ev.type === "error") {
            reply.text += (reply.text ? "\n\n" : "") + ev.message;
            reply.error = true;
          }
          if (ev.type === "done" && ev.sessionId) sessionId = ev.sessionId;
          setLive({ ...reply });
        },
        ac.signal,
      );
    } catch (e) {
      reply.text = (e as Error).message;
      reply.error = true;
    }
    setLive(null);
    setBusy(false);
    setCache({ sessionId, messages: [...messages, reply].slice(-20) });
  };

  const reset = () => {
    abort.current?.abort();
    setLive(null);
    setBusy(false);
    setCache({ sessionId: null, messages: [] });
    setOpen(false);
  };

  const dismissPinned = () => {
    if (state) setState({ ...state, message: null });
    companion("/state", { method: "PATCH", body: { message: null } }).catch(() => {});
  };

  const shown = [...convo.messages, ...(live ? [live] : [])];

  return (
    <div className={`AskClaude plus-card plus-wide ${open ? "open" : ""}`}>
      {data.showPinned && state?.message?.text && (
        <div className="AskClaude-pinned plus-fade-in">
          <Icon name="message-circle" size="0.95em" />
          <div className="plus-grow">
            <Markdown text={state.message.text} />
          </div>
          <button className="plus-icon-btn" aria-label="Dismiss" onClick={dismissPinned}>
            <Icon name="x" size="0.9em" />
          </button>
        </div>
      )}

      {open && shown.length > 0 && (
        <div className="AskClaude-thread" ref={scroller} aria-live="polite">
          {shown.map((m, i) => (
            <div key={i} className={`AskClaude-msg ${m.role} ${m.error ? "error" : ""}`}>
              {m.tools && m.tools.length > 0 && (
                <div className="AskClaude-tools">
                  {m.tools.map((t, j) => (
                    <span key={j} className="plus-chip">
                      <Icon name="tool" size="0.85em" /> {toolLabel(t)}
                    </span>
                  ))}
                </div>
              )}
              {m.role === "assistant" ? (
                m.text ? <Markdown text={m.text} /> : <span className="AskClaude-typing"><i /><i /><i /></span>
              ) : (
                <p>{m.text}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <form
        className="AskClaude-bar"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <span className="AskClaude-spark" aria-hidden>
          ✳
        </span>
        <input
          className="AskClaude-input"
          aria-label="Ask Claude"
          placeholder={data.placeholder}
          value={draft}
          disabled={busy}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => convo.messages.length && setOpen(true)}
        />
        {convo.messages.length > 0 && (
          <button type="button" className="plus-icon-btn" title="New chat" onClick={reset}>
            <Icon name="refresh-cw" size="0.9em" />
          </button>
        )}
        <button type="submit" className="plus-icon-btn" aria-label="Send" disabled={busy || !draft.trim()}>
          <Icon name="arrow-up" size="1em" />
        </button>
      </form>

      {!open && convo.messages.length === 0 && (
        <div className="AskClaude-suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="plus-btn ghost" onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default AskClaude;
