import React from "react";
import { db } from "../db/state";
import { DB } from "../lib";
import { useValue } from "../lib/db/react";
import { widgetConfigs } from "../plugins";
import { entryFor } from "../views/settings/catalogue";
import { CONTROL_WIDGETS, WidgetShuffle, defaultWidgetShuffle } from "./shuffle";
import { WIDGET_SHUFFLE_KEY } from "./shuffleActions";

const WidgetShuffleSettings: React.FC = () => {
  const settings: WidgetShuffle = { ...defaultWidgetShuffle, ...(useValue(db, WIDGET_SHUFFLE_KEY as any) as object) };
  const save = (patch: Partial<WidgetShuffle>) => DB.put(db, WIDGET_SHUFFLE_KEY as any, { ...settings, ...patch } as any);

  return (
    <section className="Studio-section plus-settings WidgetShuffle">
      <h3>When you shuffle</h3>
      <label className="Studio-switch">
        <input type="checkbox" role="switch" checked={settings.swap} onChange={(e) => save({ swap: e.target.checked })} />
        <span>
          Swap widgets too
          <small>Off: your widgets only move around.</small>
        </span>
      </label>
      {settings.swap && (
        <>
          <label>
            Bring in
            <select value={settings.max} onChange={(e) => save({ max: Number(e.target.value) })}>
              <option value={1}>One widget</option>
              <option value={2}>Up to two</option>
              <option value={3}>Up to three</option>
            </select>
          </label>
          <details>
            <summary>Swaps between {settings.pool.length} widgets</summary>
            <p className="plus-hint">Anything unticked is never added or taken away. Controls such as Focus mode and timers are always left alone.</p>
            <div className="WidgetShuffle-grid">
              {widgetConfigs
                .filter((p) => !CONTROL_WIDGETS.includes(p.key))
                .map((p) => ({ key: p.key, name: entryFor(p.key, p.name).name }))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <label key={p.key}>
                    <input
                      type="checkbox"
                      checked={settings.pool.includes(p.key)}
                      onChange={(e) =>
                        save({
                          pool: e.target.checked ? [...settings.pool, p.key] : settings.pool.filter((k) => k !== p.key),
                        })
                      }
                    />{" "}
                    {p.name}
                  </label>
                ))}
            </div>
          </details>
        </>
      )}
    </section>
  );
};

export default WidgetShuffleSettings;
