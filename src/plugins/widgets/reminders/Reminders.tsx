import React, { FC, useState } from "react";
import { Icon } from "../../../views/shared";
import { companion, useCompanion } from "../../shared/companion";
import { CompanionNotice } from "../../shared/CompanionNotice";
import { formatDue } from "../../shared/format";
import { API } from "../../types";
import { Data, Response, defaultData, visibleReminders } from "./types";
import "./Reminders.sass";

const Reminders: FC<API<Data>> = ({ data = defaultData }) => {
  const { data: res, error, setData: setRes, refresh } = useCompanion<Response>("/reminders", 60_000);
  const [completing, setCompleting] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);

  const complete = async (id: string) => {
    setCompleting((s) => new Set(s).add(id));
    try {
      await companion("/reminders/complete", { method: "POST", body: { id } });
      setTimeout(() => {
        if (res) setRes({ ...res, items: res.items.filter((r) => r.id !== id) });
      }, 500);
    } catch {
      setCompleting((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  };

  const add = async () => {
    const name = draft.trim();
    if (!name) return;
    setDraft("");
    try {
      await companion("/reminders", { method: "POST", body: { name, list: data.addTo || undefined } });
      refresh();
    } catch {
      setDraft(name);
    }
  };

  const colour = (list: string) => res?.lists.find((l) => l.name === list)?.colour ?? undefined;
  const items = res ? visibleReminders(res.items, data) : [];
  const shown = expanded ? items : items.slice(0, data.max);

  return (
    <div className="RemindersWidget plus-card">
      <div className="plus-eyebrow">
        <span>{data.title}</span>
        {res && <span className="plus-muted">{items.length}</span>}
      </div>

      {error && !res && <CompanionNotice error={error} what="Reminders" />}
      {res && items.length === 0 && <div className="plus-empty">All clear ✨</div>}

      <ul className="plus-list">
        {shown.map((r) => {
          const due = formatDue(r.due, new Date(), r.allDay);
          const done = completing.has(r.id);
          return (
            <li key={r.id} className={done ? "completing" : ""}>
              <button
                className={`plus-check ${done ? "done" : ""}`}
                aria-label={`Complete ${r.name}`}
                onClick={() => complete(r.id)}
                style={{ color: colour(r.list) }}
              />
              <div className="plus-grow">
                <div className="RemindersWidget-name">
                  {r.priority > 0 && r.priority <= 5 && <span className="RemindersWidget-prio">{"!".repeat(r.priority === 1 ? 3 : r.priority <= 5 ? 2 : 1)}</span>}
                  {r.name}
                  {r.flagged && <Icon name="flag" size="0.8em" />}
                </div>
                <div className="RemindersWidget-meta">
                  {due && <span className={`plus-chip ${due.tone}`}>{due.label}</span>}
                  {!data.lists.length || data.lists.length > 1 ? <span className="plus-muted">{r.list}</span> : null}
                </div>
                {data.showNotes && r.notes && <div className="RemindersWidget-notes">{r.notes}</div>}
              </div>
            </li>
          );
        })}
      </ul>

      {items.length > data.max && (
        <button className="plus-btn ghost RemindersWidget-more" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show less" : `${items.length - data.max} more`}
        </button>
      )}

      {data.showAdd && (res || !error) && (
        <div className="RemindersWidget-add plus-row">
          <Icon name="plus" size="1em" />
          <input
            className="plus-input"
            placeholder="New reminder"
            aria-label="New reminder"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
        </div>
      )}
    </div>
  );
};

export default Reminders;
