import React, { useEffect, useState } from "react";
import { db } from "../db/state";
import { DB } from "../lib";
import { useValue } from "../lib/db/react";
import { currentNetwork } from "./AutoShuffleRunner";
import { AUTO_KEY, AutoShuffle, Frequency, LAST_KEY, Unit, defaultAuto, defaultFrequency } from "./autoShuffle";
import type { ShuffleKind } from "./shuffleActions";

const WHAT: [ShuffleKind, string][] = [
  ["inside", "What's inside the background"],
  ["background", "The background"],
  ["widgets", "Widget arrangement"],
  ["look", "The look"],
  ["all", "Background, widgets and look"],
];

const FrequencyFields: React.FC<{ label: string; value: Frequency; onChange: (f: Frequency) => void }> = ({ label, value, onChange }) => (
  <>
    <label>
      {label}
      <select value={value.mode} onChange={(e) => onChange({ ...value, mode: e.target.value as Frequency["mode"] })}>
        <option value="off">Never</option>
        <option value="tab">Every new tab or refresh</option>
        <option value="every">Every so often</option>
        <option value="daily">Once a day</option>
      </select>
    </label>
    {value.mode === "every" && (
      <div className="AutoShuffle-every">
        <input
          type="number"
          min={1}
          aria-label={`${label}: amount`}
          value={value.every || ""}
          onChange={(e) => onChange({ ...value, every: Number(e.target.value) })}
        />
        <select aria-label={`${label}: unit`} value={value.unit} onChange={(e) => onChange({ ...value, unit: e.target.value as Unit })}>
          <option value="seconds">seconds</option>
          <option value="minutes">minutes</option>
          <option value="hours">hours</option>
        </select>
      </div>
    )}
  </>
);

const AutoShuffleSettings: React.FC = () => {
  const auto: AutoShuffle = { ...defaultAuto, ...(useValue(db, AUTO_KEY) as AutoShuffle | undefined) };
  const [network, setNetwork] = useState<string | null>();
  const [error, setError] = useState(false);

  const save = (patch: Partial<AutoShuffle>) => {
    DB.put(db, AUTO_KEY as any, { ...auto, ...patch } as any);
    // Count from now, so closing settings doesn't shuffle straight away.
    DB.put(db, LAST_KEY as any, Date.now() as any);
  };

  useEffect(() => {
    if (auto.home) currentNetwork().then(setNetwork);
  }, [auto.home]);

  const setHome = async () => {
    const id = await currentNetwork();
    setError(!id);
    if (!id) return;
    setNetwork(id);
    save({ home: id, away: auto.away ?? defaultFrequency });
  };

  const on = auto.mode !== "off" || (!!auto.home && auto.away?.mode !== "off");

  return (
    <div className="plus-settings AutoShuffle">
      <FrequencyFields label={auto.home ? "At home" : "How often"} value={auto} onChange={save} />
      {auto.home && (
        <FrequencyFields label="Everywhere else" value={auto.away ?? defaultFrequency} onChange={(away) => save({ away })} />
      )}
      {on && (
        <label>
          What changes
          <select value={auto.what} onChange={(e) => save({ what: e.target.value as ShuffleKind })}>
            {WHAT.map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="Studio-switch">
        <input
          type="checkbox"
          role="switch"
          checked={!!auto.home}
          onChange={(e) => (e.target.checked ? setHome() : save({ home: undefined }))}
        />
        <span>
          Different when I'm out
          <small>This network counts as home. Needs the companion.</small>
        </span>
      </label>
      {auto.home && network !== undefined && (
        <p className="plus-hint">
          {network === auto.home ? "You're at home now." : "You're not on your home network."}{" "}
          {network && network !== auto.home && <a onClick={setHome}>Make this one home</a>}
        </p>
      )}
      {error && <p className="plus-hint plus-error">Couldn't tell which network this is. Check the companion is running and you're online.</p>}
    </div>
  );
};

export default AutoShuffleSettings;
