import React from "react";
import { WidgetDisplay as WidgetDisplayType } from "../../db/state";
import PositionInput from "./PositionInput";

type Props = {
  display: WidgetDisplayType;
  onChange: (display: Partial<WidgetDisplayType>) => void;
};

const WidgetDisplay: React.FC<Props> = ({ display, onChange }) => (
  <div className="Studio-placement">
    <PositionInput value={display.position} onChange={(position) => onChange({ position })} />
    <label className="Studio-slider">
      <span>Size</span>
      <input
        type="range"
        value={display.fontSize ?? 24}
        min="2"
        max="100"
        step="2"
        onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
      />
    </label>
  </div>
);

export default WidgetDisplay;
