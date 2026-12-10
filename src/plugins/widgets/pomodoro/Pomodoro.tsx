import React, { FC, useEffect, useRef } from "react";
import { useTime } from "../../../hooks";
import { Icon } from "../../../views/shared";
import { formatClock, localDateKey } from "../../shared/format";
import { readFocusMode, startFocus, stopFocus } from "../../shared/focusMode";
import { chime, notify } from "../../shared/soundscapes";
import { API } from "../../types";
import {
  PHASE_LABEL,
  Phase,
  Settings,
  Timer,
  defaultSettings,
  initialTimer,
  pause,
  progress,
  remaining,
  reset,
  selectPhase,
  skip,
  start,
  tick,
} from "./logic";
import "./Pomodoro.sass";

const R = 52;
const C = 2 * Math.PI * R;

const Pomodoro: FC<API<Settings, Timer>> = ({ data, cache, setCache }) => {
  const s = { ...defaultSettings, ...data };
  const now = useTime("absolute").getTime();
  const today = localDateKey(new Date(now));
  const timer = cache ?? initialTimer(today);
  const titleRef = useRef(document.title);

  const syncFocusMode = async (t: Timer) => {
    if (!s.blockDuringWork) return;
    if (t.status === "running" && t.phase === "work" && t.endsAt) {
      await startFocus(Math.ceil((t.endsAt - Date.now()) / 60_000), "pomodoro");
    } else {
      const fm = await readFocusMode();
      if (fm.active && fm.source === "pomodoro") await stopFocus();
    }
  };

  const update = (t: Timer) => {
    setCache(t);
    syncFocusMode(t);
  };

  // Advance phases as time passes (also catches up after the tab was closed).
  useEffect(() => {
    const { timer: next, finished } = tick(timer, s, now, today);
    if (next !== timer) setCache(next);
    if (finished) {
      if (s.sound) chime();
      if (s.notify) {
        notify(
          finished === "work" ? "Focus session complete" : "Break's over",
          finished === "work" ? `Time for a ${PHASE_LABEL[next.phase].toLowerCase()}.` : "Ready for another focus session?",
        );
      }
      syncFocusMode(next);
    }
  }, [now]);

  const left = remaining(timer, s, now);
  const pct = progress(timer, s, now);

  useEffect(() => {
    if (!s.showInTitle) return;
    if (timer.status === "running") document.title = `${formatClock(left)} · ${PHASE_LABEL[timer.phase]}`;
    else document.title = titleRef.current;
  }, [left, timer.status, s.showInTitle]);
  useEffect(() => () => void (document.title = titleRef.current), []);

  const dots = Array.from({ length: s.longEvery }, (_, i) => i < timer.cycle);

  return (
    <div className={`Pomodoro plus-card phase-${timer.phase} ${timer.status}`}>
      <div className="Pomodoro-tabs" role="tablist">
        {(["work", "short", "long"] as Phase[]).map((p) => (
          <button
            key={p}
            role="tab"
            aria-selected={timer.phase === p}
            className={timer.phase === p ? "active" : ""}
            onClick={() => update(selectPhase(timer, p))}
          >
            {PHASE_LABEL[p]}
          </button>
        ))}
      </div>

      <div className="Pomodoro-dial">
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle className="track" cx="60" cy="60" r={R} />
          <circle
            className="bar"
            cx="60"
            cy="60"
            r={R}
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct)}
          />
        </svg>
        <div className="Pomodoro-time" data-testid="pomodoro-time">
          {formatClock(left)}
        </div>
      </div>

      <div className="Pomodoro-controls">
        <button className="plus-icon-btn" title="Reset" onClick={() => update(reset(timer))}>
          <Icon name="rotate-ccw" />
        </button>
        {timer.status === "running" ? (
          <button className="plus-btn primary Pomodoro-main" onClick={() => update(pause(timer, Date.now()))}>
            <Icon name="pause" /> Pause
          </button>
        ) : (
          <button className="plus-btn primary Pomodoro-main" onClick={() => update(start(timer, s, Date.now()))}>
            <Icon name="play" /> {timer.status === "paused" ? "Resume" : "Start"}
          </button>
        )}
        <button className="plus-icon-btn" title="Skip" onClick={() => update(skip(timer, s))}>
          <Icon name="skip-forward" />
        </button>
      </div>

      <div className="Pomodoro-footer">
        <span className="Pomodoro-dots" title="Sessions until long break">
          {dots.map((on, i) => (
            <i key={i} className={on ? "on" : ""} />
          ))}
        </span>
        <span>{timer.today.count} today</span>
        {s.blockDuringWork && (
          <span title="Distracting sites are blocked during focus sessions">
            <Icon name="shield" />
          </span>
        )}
      </div>
    </div>
  );
};

export default Pomodoro;
