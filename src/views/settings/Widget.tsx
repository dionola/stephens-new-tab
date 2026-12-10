import React from "react";
import { setWidgetDisplay } from "../../db/action";
import { WidgetState } from "../../db/state";
import { getConfig } from "../../plugins";
import { Icon } from "../shared";
import PluginContainer from "../shared/Plugin";
import { POSITION_NAMES, entryFor } from "./catalogue";
import WidgetDisplay from "./WidgetDisplay";

interface Props {
  plugin: WidgetState;
  open: boolean;
  onToggle: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove: () => void;
}

const Widget: React.FC<Props> = ({ plugin, open, onToggle, onMoveDown, onMoveUp, onRemove }) => {
  const config = getConfig(plugin.key);
  const entry = entryFor(plugin.key, config.name);
  const setDisplay = setWidgetDisplay.bind(null, plugin.id);
  const [confirm, setConfirm] = React.useState(false);

  return (
    <li className={`Studio-item ${open ? "open" : ""}`}>
      <button className="Studio-item-head" onClick={onToggle} aria-expanded={open}>
        <Icon name={entry.icon} size={16} />
        <span className="Studio-item-name">{entry.name}</span>
        <span className="Studio-chip">{POSITION_NAMES[plugin.display.position] ?? ""}</span>
        <Icon name="chevron-down" size={15} />
      </button>

      {open && (
        <div className="Studio-item-body">
          {config.settingsComponent && (
            <PluginContainer id={plugin.id} component={config.settingsComponent} />
          )}

          <h4>Placement</h4>
          <WidgetDisplay display={plugin.display} onChange={setDisplay} />

          <details className="Studio-more">
            <summary>Font and colour</summary>
            <label>
              Font
              <input
                type="text"
                value={plugin.display.fontFamily ?? ""}
                placeholder="Theme font"
                onChange={(e) => setDisplay({ fontFamily: e.target.value })}
              />
            </label>
            <label>
              Weight
              <select
                value={plugin.display.fontWeight ?? ""}
                onChange={(e) =>
                  setDisplay({ fontWeight: e.target.value ? Number(e.target.value) : undefined })
                }
              >
                <option value="">Default</option>
                <option value="100">Thin</option>
                <option value="300">Light</option>
                <option value="400">Regular</option>
                <option value="500">Medium</option>
                <option value="700">Bold</option>
                <option value="900">Black</option>
              </select>
            </label>
            <label className="Studio-row">
              <span>Colour</span>
              <input
                type="color"
                value={plugin.display.colour ?? "#ffffff"}
                onChange={(e) => setDisplay({ colour: e.target.value })}
              />
            </label>
          </details>

          <div className="Studio-item-actions">
            <button className="Studio-icon" onClick={onMoveUp} disabled={!onMoveUp} title="Move up" aria-label="Move up">
              <Icon name="arrow-up" size={15} />
            </button>
            <button className="Studio-icon" onClick={onMoveDown} disabled={!onMoveDown} title="Move down" aria-label="Move down">
              <Icon name="arrow-down" size={15} />
            </button>
            <span className="plus-grow" />
            {confirm ? (
              <button className="Studio-ghost danger" onClick={onRemove}>
                Remove {entry.name}?
              </button>
            ) : (
              <button className="Studio-ghost" onClick={() => setConfirm(true)}>
                <Icon name="trash-2" size={14} /> Remove
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
};

export default Widget;
