import React, { useContext, useEffect, useLayoutEffect, useRef } from "react";
import { UiContext } from "../contexts/ui";
import { db } from "../db/state";
import { DB } from "../lib";
import { useValue } from "../lib/db/react";
import { companion } from "../plugins/shared/companion";
import { AUTO_KEY, AutoShuffle, LAST_KEY, defaultAuto, frequencyFor, isDue } from "./autoShuffle";
import { shuffle } from "./shuffleActions";

export async function currentNetwork(): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 2000);
  try {
    return (await companion<{ id: string | null }>("/network", { signal: ctrl.signal })).id;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Shuffles when it's due. Paused while settings are open or the tab is hidden. */
const AutoShuffleRunner: React.FC = () => {
  const auto: AutoShuffle = { ...defaultAuto, ...(useValue(db, AUTO_KEY) as AutoShuffle | undefined) };
  const { settings } = useContext(UiContext);
  const opening = useRef(true);
  const network = useRef<{ id: string | null; at: number }>();
  const active = auto.mode !== "off" || (!!auto.home && !!auto.away && auto.away.mode !== "off");

  const check = async () => {
    if (!active || settings || document.hidden) return;
    const onOpen = opening.current;
    opening.current = false;
    // Without home/away there's nothing to wait for, so this runs before paint.
    if (auto.home) {
      if (!network.current || Date.now() - network.current.at > 30_000)
        network.current = { id: await currentNetwork(), at: Date.now() };
    }
    const frequency = frequencyFor(auto, network.current?.id ?? null);
    const last = (DB.get(db, LAST_KEY as any) as unknown as number | undefined) ?? 0;
    if (!isDue(frequency, last, Date.now(), onOpen)) return;
    DB.put(db, LAST_KEY as any, Date.now() as any);
    shuffle(auto.what, { auto: true, onOpen });
  };

  const latest = useRef(check);
  latest.current = check;

  useLayoutEffect(() => {
    latest.current();
  }, []);

  useEffect(() => {
    if (!active) return;
    const tick = () => latest.current();
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active]);

  return null;
};

export default AutoShuffleRunner;
