import React, { FC } from "react";
import { API } from "../../types";
import { Data, defaultData } from "./Discover";
import { STORY_KINDS } from "./stories";

const DiscoverSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const weights = { ...defaultData.weights, ...data.weights };
  return (
    <div className="plus-settings">
      <p className="plus-hint">Each new tab shows a random story. Set how often each kind appears (0 = never).</p>
      {STORY_KINDS.map((k) => (
        <label key={k.key}>
          {k.name} <span className="plus-muted">— {k.description}</span>
          <input
            type="range"
            min={0}
            max={5}
            value={weights[k.key]}
            onChange={(e) => setData({ ...data, weights: { ...weights, [k.key]: Number(e.target.value) } })}
          />
        </label>
      ))}
    </div>
  );
};

export default DiscoverSettings;
