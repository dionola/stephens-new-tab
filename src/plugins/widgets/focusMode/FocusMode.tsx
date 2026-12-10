import React, { FC, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTime } from "../../../hooks";
import { Icon } from "../../../views/shared";
import { effectiveFocusMode, startFocus, stopFocus, useFocusMode } from "../../shared/focusMode";
import { formatClock, localDateKey } from "../../shared/format";
import { SOUNDSCAPES, SoundscapeKey, chime, soundscapes } from "../../shared/soundscapes";
import { API } from "../../types";
import { selectTodayFocus } from "../dailyFocus/select";
import { Data, PRESETS, defaultData } from "./types";
import "./FocusMode.sass";

const FocusMode: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const now = useTime("absolute");
  const [raw] = useFocusMode();
  const fm = effectiveFocusMode(raw, now.getTime());
  const [sound, setSound] = useState<SoundscapeKey | null>(soundscapes.current);

  // Session ended by timer: tidy up state and audio.
  useEffect(() => {
    if (raw.active && !fm.active) {
      stopFocus();
      soundscapes.stop();
      setSound(null);
      chime();
    }
  }, [raw.active, fm.active]);

  // Stop audio when focus is ended elsewhere (another tab, Claude, Pomodoro).
  useEffect(() => {
    if (!fm.active && soundscapes.current) {
      soundscapes.stop();
      setSound(null);
    }
  }, [fm.active]);

  const begin = () => {
    startFocus(data.minutes || null, "focus");
    if (data.sound) {
      soundscapes.setVolume(data.volume);
      soundscapes.play(data.sound);
      setSound(data.sound);
    }
  };

  const end = () => {
    stopFocus();
    soundscapes.stop();
    setSound(null);
  };

  const pickSound = (key: SoundscapeKey | null) => {
    if (!key || key === sound) {
      soundscapes.stop();
      setSound(null);
    } else {
      soundscapes.setVolume(data.volume);
      soundscapes.play(key);
      setSound(key);
    }
    setData({ ...data, sound: key === sound ? null : key });
  };

  if (!fm.active) {
    if (data.compact) {
      return (
        <button className="plus-btn FocusMode-launch" onClick={begin}>
          <Icon name="target" /> Focus
        </button>
      );
    }
    return (
      <div className="FocusMode plus-card">
        <div className="plus-eyebrow">
          <span>Focus Mode</span>
          {raw.blockSites && (
            <span title={`${raw.blocklist.length} sites will prompt before opening`}>
              <Icon name="shield" /> {raw.blocklist.length}
            </span>
          )}
        </div>
        <div className="FocusMode-presets" role="radiogroup" aria-label="Duration">
          {PRESETS.map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={data.minutes === m}
              className={`plus-chip ${data.minutes === m ? "selected" : ""}`}
              onClick={() => setData({ ...data, minutes: m })}
            >
              {m ? `${m}m` : "∞"}
            </button>
          ))}
        </div>
        <SoundPicker current={data.sound} onPick={(k) => setData({ ...data, sound: k === data.sound ? null : k })} />
        <button className="plus-btn primary FocusMode-start" onClick={begin}>
          <Icon name="target" /> Start focusing
        </button>
      </div>
    );
  }

  const left = fm.endsAt ? fm.endsAt - now.getTime() : null;
  const elapsed = fm.startedAt ? now.getTime() - fm.startedAt : 0;
  const focusText = selectTodayFocus(localDateKey(now));

  return createPortal(
    <div className="FocusMode-overlay" role="dialog" aria-label="Focus mode">
      <div className="FocusMode-overlay-inner plus-fade-in">
        <div className="FocusMode-kicker">
          {fm.source === "pomodoro" ? "Pomodoro focus session" : fm.source === "claude" ? "Focus mode · started by Claude" : "Focus mode"}
        </div>
        <div className="FocusMode-clock" data-testid="focus-clock">
          {left != null ? formatClock(left) : formatClock(elapsed)}
        </div>
        <div className="FocusMode-sub">{left != null ? "remaining" : "elapsed"}</div>
        {focusText && (
          <div className="FocusMode-goal">
            <span>Today</span>
            {focusText}
          </div>
        )}
        <SoundPicker current={sound} onPick={pickSound} />
        {sound && (
          <input
            className="FocusMode-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            aria-label="Volume"
            value={data.volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              soundscapes.setVolume(v);
              setData({ ...data, volume: v });
            }}
          />
        )}
        <div className="FocusMode-footer">
          {raw.blockSites && raw.blocklist.length > 0 && (
            <span className="plus-muted">
              <Icon name="shield" /> {raw.blocklist.length} distracting sites will ask before opening
            </span>
          )}
          <button className="plus-btn" onClick={end}>
            End session
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

const SoundPicker: FC<{ current: SoundscapeKey | null; onPick: (k: SoundscapeKey | null) => void }> = ({
  current,
  onPick,
}) => (
  <div className="FocusMode-sounds" role="group" aria-label="Soundscape">
    {SOUNDSCAPES.map((s) => (
      <button
        key={s.key}
        className={`plus-chip ${current === s.key ? "selected" : ""}`}
        aria-pressed={current === s.key}
        onClick={() => onPick(s.key)}
      >
        <Icon name={s.icon} size="0.9em" /> {s.name}
      </button>
    ))}
  </div>
);

export default FocusMode;
