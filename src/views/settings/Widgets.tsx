import React from "react";
import { addWidget, removeWidget, reorderWidget } from "../../db/action";
import { selectWidgets } from "../../db/select";
import { db } from "../../db/state";
import { useSelector } from "../../lib/db/react";
import { widgetConfigs } from "../../plugins";
import WidgetShuffleSettings from "../../plus/WidgetShuffleSettings";
import { Icon } from "../shared";
import { WIDGET_GROUPS, entryFor } from "./catalogue";
import Widget from "./Widget";

const AddPicker: React.FC<{ onPick: (key: string) => void; onCancel: () => void }> = ({
  onPick,
  onCancel,
}) => {
  const [q, setQ] = React.useState("");
  const items = widgetConfigs
    .map((p) => ({ key: p.key, description: p.description, ...entryFor(p.key, p.name) }))
    .filter((w) =>
      `${w.name} ${w.description} ${w.group}`.toLowerCase().includes(q.trim().toLowerCase()),
    );

  return (
    <section className="Studio-section Studio-picker">
      <div className="Studio-search">
        <Icon name="search" size={15} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              onCancel();
            }
            if (e.key === "Enter" && items[0]) onPick(items[0].key);
          }}
          placeholder="Find a widget"
          aria-label="Find a widget"
        />
        <button className="Studio-icon" onClick={onCancel} aria-label="Cancel">
          <Icon name="x" size={15} />
        </button>
      </div>
      {WIDGET_GROUPS.map((group) => {
        const inGroup = items.filter((w) => (w.group ?? "Glance") === group);
        if (!inGroup.length) return null;
        return (
          <div key={group}>
            <h4>{group}</h4>
            <div className="Studio-tiles small">
              {inGroup.map((w) => (
                <button key={w.key} className="Studio-tile" onClick={() => onPick(w.key)} title={w.description}>
                  <Icon name={w.icon} size={16} />
                  <span>{w.name}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {!items.length && <p className="plus-hint">Nothing matches “{q}”.</p>}
    </section>
  );
};

const Widgets: React.FC = () => {
  const widgets = useSelector(db, selectWidgets);
  const [adding, setAdding] = React.useState(false);
  const [openId, setOpenId] = React.useState<string | null>(null);

  return (
    <div className="WidgetsSettings">
      {adding ? (
        <AddPicker
          onCancel={() => setAdding(false)}
          onPick={(key) => {
            setOpenId(addWidget(key));
            setAdding(false);
          }}
        />
      ) : (
        <button className="Studio-add" onClick={() => setAdding(true)}>
          <Icon name="plus" size={16} /> Add a widget
        </button>
      )}

      {!adding && widgets.length === 0 && (
        <p className="Studio-empty">No widgets. Just the background, which is lovely too.</p>
      )}

      {!adding && (
        <ul className="Studio-list">
          {widgets.map((widget, index) => (
            <Widget
              key={widget.id}
              plugin={widget}
              open={openId === widget.id}
              onToggle={() => setOpenId((id) => (id === widget.id ? null : widget.id))}
              onMoveUp={index > 0 ? () => reorderWidget(index, index - 1) : undefined}
              onMoveDown={index < widgets.length - 1 ? () => reorderWidget(index, index + 1) : undefined}
              onRemove={() => removeWidget(widget.id)}
            />
          ))}
        </ul>
      )}

      {!adding && <WidgetShuffleSettings />}
    </div>
  );
};

export default Widgets;
