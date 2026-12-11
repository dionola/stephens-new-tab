import React, { FC } from "react";
import { useCompanion } from "../../shared/companion";
import { CompanionNotice } from "../../shared/CompanionNotice";
import { API } from "../../types";
import "./Steps.sass";

type Day = { date: string; steps: number; goal: number };
type Res = {
  days: Day[];
  today: Day | null;
  goal: number;
  streak: number;
  average: number;
  lastDate: string | null;
};
export type Data = { style: "ring" | "compact" | "line"; showWeek: boolean };
export const defaultData: Data = { style: "ring", showWeek: true };

const R = 42;
const C = 2 * Math.PI * R;

const Steps: FC<API<Data>> = ({ data = defaultData }) => {
  const { data: res, error } = useCompanion<Res>("/garmin/steps", 10 * 60_000);
  if (!res) {
    return error ? (
      <div className="StepsWidget plus-card">
        <div className="plus-eyebrow"><span>Steps</span></div>
        {error.code === "unavailable" ? (
          <div className="steps-connect">
            <div>Copy your API key from Garmin Connect, then run:</div>
            <code>npm run garmin:key</code>
          </div>
        ) : error.code === "permission_denied" ? (
          <div className="steps-connect">{error.message}</div>
        ) : (
          <CompanionNotice error={error} what="Garmin" />
        )}
      </div>
    ) : null;
  }
  // Nothing for today or yesterday means the watch hasn't synced, which isn't the same as zero steps.
  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString("en-CA");
  if (!res.lastDate || res.lastDate < yesterday) {
    const since = res.lastDate
      ? `No steps since ${new Date(res.lastDate + "T12:00").toLocaleDateString(undefined, { day: "numeric", month: "short" })}`
      : "No steps recorded yet";
    return data.style === "ring" ? (
      <div className="StepsWidget plus-card">
        <div className="plus-eyebrow"><span>Steps · Garmin</span></div>
        <div className="steps-connect">{since}. Sync your watch with the Garmin Connect app.</div>
      </div>
    ) : (
      <div className="StepsWidget line">
        <span className="plus-muted">{since} · sync your watch</span>
      </div>
    );
  }
  const today = res.today?.steps ?? 0;
  const goal = res.goal || 10000;
  const pct = Math.min(1, today / goal);
  const max = Math.max(goal, ...res.days.map((d) => d.steps));

  if (data.style === "line") {
    const left = goal - today;
    return (
      <div className="StepsWidget line">
        {today.toLocaleString()} steps
        <span className="plus-muted">{left > 0 ? ` · ${left.toLocaleString()} to go` : " · goal reached"}</span>
      </div>
    );
  }

  if (data.style === "compact") {
    return (
      <div className="StepsWidget compact">
        <span className="steps-num">{today.toLocaleString()}</span> <span className="plus-muted">steps</span>
        <div className="plus-progress"><div style={{ width: `${pct * 100}%` }} /></div>
      </div>
    );
  }

  return (
    <div className="StepsWidget plus-card">
      <div className="plus-eyebrow">
        <span>Steps · Garmin</span>
        {res.streak > 1 && <span>{res.streak}-day streak 🔥</span>}
      </div>
      <div className="steps-main">
        <div className="steps-ring">
          <svg viewBox="0 0 100 100" aria-hidden>
            <circle className="track" cx="50" cy="50" r={R} />
            <circle className={`bar ${pct >= 1 ? "done" : ""}`} cx="50" cy="50" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
          </svg>
          <div className="steps-center">
            <div className="steps-num" data-testid="steps-today">{today.toLocaleString()}</div>
            <div className="plus-muted">of {goal.toLocaleString()}</div>
          </div>
        </div>
        {data.showWeek && (
          <div className="steps-week">
            <div className="steps-bars">
              {res.days.map((d) => (
                <div key={d.date} className="steps-bar-col" title={`${d.date}: ${d.steps.toLocaleString()}`}>
                  <div className={`steps-bar ${d.steps >= (d.goal || goal) ? "hit" : ""}`} style={{ height: `${(d.steps / max) * 100}%` }} />
                  <span>{new Date(d.date + "T12:00").toLocaleDateString(undefined, { weekday: "narrow" })}</span>
                </div>
              ))}
              <div className="steps-goal-line" style={{ bottom: `calc(${(goal / max) * 100}% * 0.8 + 1.1em)` }} />
            </div>
            <div className="plus-muted steps-avg">avg {res.average.toLocaleString()}/day</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Steps;
