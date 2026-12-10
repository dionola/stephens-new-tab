import React, { FC } from "react";
import { useTime } from "../../../hooks";
import { Icon } from "../../../views/shared";
import { useCompanion } from "../../shared/companion";
import { CompanionNotice } from "../../shared/CompanionNotice";
import { API } from "../../types";
import { CalEvent, Data, captionEvent, defaultData, groupEvents, nextUp } from "./types";
import { Caption } from "../../shared/Caption";
import "./Calendar.sass";

const fmt = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

const Calendar: FC<API<Data>> = ({ data = defaultData }) => {
  const now = useTime("absolute");
  const { data: res, error } = useCompanion<{ events: CalEvent[] }>("/calendar", 5 * 60_000);
  const events = res?.events ?? [];
  const groups = groupEvents(events, data, now);
  const next = nextUp(events.filter((e) => !(data.hidden ?? []).includes(e.calendar)), now);
  let budget = data.max;

  if (data.style === "caption") {
    if (error && !res) return null;
    const pick = captionEvent(events.filter((e) => !(data.hidden ?? []).includes(e.calendar)), now, fmt);
    if (!pick) return null;
    const { event: e } = pick;
    return (
      <div className="CalendarWidget style-caption">
        <Caption
          fadeKey={e.id}
          kicker={
            <>
              <span className="CalendarWidget-dot" style={{ background: e.colour ?? "currentColor" }} /> {pick.kicker}
            </>
          }
          title={e.title}
          sub={[e.allDay ? "All day" : `${fmt(e.start)} – ${fmt(e.end)}`, e.location, e.calendar].filter(Boolean).join(" · ")}
        />
      </div>
    );
  }

  return (
    <div className="CalendarWidget plus-card">
      <div className="plus-eyebrow">
        <span>{now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</span>
      </div>
      {error && !res && <CompanionNotice error={error} what="Calendar" />}
      {next && next.inMinutes > 0 && next.inMinutes <= 90 && (
        <div className="CalendarWidget-next">
          <Icon name="clock" size="0.9em" /> {next.event.title} in {next.inMinutes} min
        </div>
      )}
      {res && !groups.length && <div className="plus-empty">Nothing scheduled 🌿</div>}
      {groups.map((g) => (
        <div key={g.label} className="CalendarWidget-group">
          {groups.length > 1 || g.label !== "Today" ? <div className="CalendarWidget-day">{g.label}</div> : null}
          <ul className="plus-list">
            {g.events.slice(0, Math.max(0, budget)).map((e) => {
              budget--;
              const live = !e.allDay && Date.parse(e.start) <= now.getTime() && Date.parse(e.end) > now.getTime();
              return (
                <li key={e.id + g.label} className={live ? "live" : ""}>
                  <span className="CalendarWidget-bar" style={{ background: e.colour ?? "currentColor" }} />
                  <div className="plus-grow">
                    <div className="plus-ellipsis CalendarWidget-title">{e.title}</div>
                    <div className="plus-muted CalendarWidget-when">
                      {e.allDay ? "All day" : `${fmt(e.start)} – ${fmt(e.end)}`}
                      {e.location ? ` · ${e.location}` : ""}
                    </div>
                  </div>
                  {live && <span className="plus-chip today">Now</span>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default Calendar;
