import React from "react";
import { exportStore, importStore, resetStore } from "../../db/action";
import AutoShuffleSettings from "../../plus/AutoShuffleSettings";
import { Icon } from "../shared";
import Persist from "./Persist";
import System from "./System";

const download = () => {
  const url = URL.createObjectURL(
    new Blob([exportStore()], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `diurne-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

const upload = (onError: (m: string) => void) => {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    file
      .text()
      .then((text) => importStore(JSON.parse(text)))
      .catch((e) => onError(`That file couldn't be read: ${e.message}`));
  });
  input.click();
};

const More: React.FC = () => {
  const [error, setError] = React.useState<string | null>(null);
  const [confirmReset, setConfirmReset] = React.useState(false);

  return (
    <div className="More">
      <section className="Studio-section">
        <h3>Auto shuffle</h3>
        <AutoShuffleSettings />
      </section>

      <section className="Studio-section">
        <h3>Region</h3>
        <System />
      </section>

      <section className="Studio-section">
        <h3>Your setup</h3>
        <div className="Studio-buttons">
          <button className="Studio-ghost" onClick={download}>
            <Icon name="download" size={15} /> Back up
          </button>
          <button className="Studio-ghost" onClick={() => upload(setError)}>
            <Icon name="upload" size={15} /> Restore
          </button>
          {confirmReset ? (
            <button className="Studio-ghost danger" onClick={() => resetStore()}>
              <Icon name="trash-2" size={15} /> Really erase everything?
            </button>
          ) : (
            <button className="Studio-ghost" onClick={() => setConfirmReset(true)}>
              <Icon name="trash-2" size={15} /> Start over
            </button>
          )}
        </div>
        {error && <p className="plus-hint plus-error">{error}</p>}
        <Persist />
      </section>

      <section className="Studio-section">
        <h3>Shortcuts</h3>
        <dl className="Studio-shortcuts">
          <dt><kbd>⌘K</kbd> or <kbd>/</kbd></dt><dd>Command bar: play music, add reminders, ask Claude</dd>
          <dt><kbd>S</kbd></dt><dd>Open or close settings</dd>
          <dt><kbd>W</kbd></dt><dd>Hide or show widgets</dd>
          <dt><kbd>F</kbd></dt><dd>Fullscreen</dd>
        </dl>
      </section>
    </div>
  );
};

export default More;
