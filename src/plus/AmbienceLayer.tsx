import React, { useEffect, useRef, useState } from "react";
import { db } from "../db/state";
import { useValue } from "../lib/db/react";
import {
  AMBIENCE_KEY,
  Ambience,
  ambienceClasses,
  hasLayers,
  nightDimAmount,
  withDefaults,
} from "./ambience";
import "./Ambience.sass";

export const useAmbienceSettings = (): Ambience =>
  withDefaults(useValue(db, AMBIENCE_KEY));

const isBusy = () => {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return true;
  // Don't hide while settings or the command bar are open.
  return !!document.querySelector(".Settings, .Palette");
};

/** Tracks inactivity; only re-renders when the idle state actually flips. */
function useIdle(seconds: number): boolean {
  const [idle, setIdle] = useState(false);
  const idleRef = useRef(false);

  useEffect(() => {
    if (!seconds) {
      idleRef.current = false;
      setIdle(false);
      return;
    }
    let timer: number;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (isBusy()) return arm();
        idleRef.current = true;
        setIdle(true);
      }, seconds * 1000);
    };
    const wake = () => {
      if (idleRef.current) {
        idleRef.current = false;
        setIdle(false);
      }
      arm();
    };
    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "wheel",
      "touchstart",
      "focusin",
    ] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    arm();
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [seconds]);

  return idle;
}

function useNightDim(enabled: boolean): number {
  const [amount, setAmount] = useState(() =>
    enabled ? nightDimAmount(new Date()) : 0,
  );
  useEffect(() => {
    if (!enabled) return setAmount(0);
    const update = () => setAmount(nightDimAmount(new Date()));
    update();
    const id = window.setInterval(update, 5 * 60_000);
    return () => window.clearInterval(id);
  }, [enabled]);
  return amount;
}

/** Classes for the dashboard root plus the layers drawn above the wallpaper. */
export function useAmbience(): { className: string; layers: React.ReactNode } {
  const a = useAmbienceSettings();
  const idle = useIdle(a.idleHide);
  const dim = useNightDim(a.nightDim);

  const layers = hasLayers(a) ? (
    <div className="Ambience fullscreen" aria-hidden="true">
      {dim > 0 && (
        <div className="Ambience-dim fullscreen" style={{ opacity: dim }} />
      )}
      {a.vignette && <div className="Ambience-vignette fullscreen" />}
      {a.grain && (
        <div className="Ambience-grain-clip fullscreen">
          <div className="Ambience-grain" />
        </div>
      )}
    </div>
  ) : null;

  return { className: ambienceClasses(a, idle), layers };
}
