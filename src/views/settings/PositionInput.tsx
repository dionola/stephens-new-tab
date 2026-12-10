import React from "react";
import { WidgetPosition } from "../../db/state";
import { POSITION_NAMES } from "./catalogue";

const POSITIONS = Object.keys(POSITION_NAMES) as WidgetPosition[];

type Props = {
  value: WidgetPosition;
  onChange: (value: WidgetPosition) => void;
};

/** A tiny screen: click where the widget should sit. */
const PositionInput: React.FC<Props> = ({ value, onChange }) => (
  <div className="Studio-position" role="radiogroup" aria-label="Position">
    {POSITIONS.map((p) => (
      <button
        key={p}
        role="radio"
        aria-checked={p === value}
        aria-label={POSITION_NAMES[p]}
        title={POSITION_NAMES[p]}
        className={p === value ? "active" : ""}
        onClick={() => onChange(p)}
      >
        <i />
      </button>
    ))}
  </div>
);

export default PositionInput;
