import React, { FC } from "react";
import { useTime } from "../../../hooks";
import { MondPlayer } from "../../shared/MondPlayer";
import { API } from "../../types";
import { Data, ampm, clock, defaultData, greeting, hours, mondDate, timeInWords } from "./logic";
import "./DesktopClock.sass";

const DesktopClock: FC<API<Data>> = ({ data = defaultData }) => {
  const now = useTime();
  const d = { ...defaultData, ...data };
  const weekday = now.toLocaleDateString(undefined, { weekday: "long" });
  const longDate = now.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

  switch (d.preset) {
    case "mond":
      return (
        <div className="DesktopClock preset-mond">
          <div className="mond-day">{weekday}</div>
          <div className="mond-date">{mondDate(now)}</div>
          <div className="mond-time">
            - {clock(now, d.hour12)}
            {d.hour12 && ` ${ampm(now)}`} -
          </div>
          {d.showPlayer && <MondPlayer />}
        </div>
      );
    case "simple-clean":
      return (
        <div className="DesktopClock preset-simple-clean">
          <div className="sc-greeting">{greeting(now, d.name)}</div>
          <div className="sc-time">{clock(now, d.hour12)}</div>
          <div className="sc-date">
            {weekday}, {longDate}.
          </div>
        </div>
      );
    case "elegant":
      return (
        <div className="DesktopClock preset-elegant">
          <div className="el-time">{clock(now, d.hour12)}</div>
          <div className="el-date">
            {weekday}, {longDate}
          </div>
        </div>
      );
    case "elegance":
      return (
        <div className="DesktopClock preset-elegance">
          <div className="eg-time">{clock(now, d.hour12)}</div>
          <div className="eg-divider" />
          <div className="eg-side">
            <div className="eg-day">{weekday}</div>
            <div className="eg-date">{now.toLocaleDateString(undefined, { day: "numeric", month: "long" })}</div>
            <div className="eg-year">{now.getFullYear()}</div>
          </div>
        </div>
      );
    case "stacked":
      return (
        <div className="DesktopClock preset-stacked">
          <div className="st-h">{hours(now, d.hour12).padStart(2, "0")}</div>
          <div className="st-m">{String(now.getMinutes()).padStart(2, "0")}</div>
          <div className="st-date">{now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</div>
        </div>
      );
    case "words":
      return (
        <div className="DesktopClock preset-words">
          <div className="wd-text">{timeInWords(now)}</div>
          <div className="wd-date">{weekday.toLowerCase()}, {longDate.toLowerCase()}</div>
        </div>
      );
    case "lowercase":
    default:
      return (
        <div className="DesktopClock preset-lowercase">
          <div className="lc-day">{weekday.toLowerCase()}</div>
          <div className="lc-line">
            {now.toLocaleDateString(undefined, { month: "long", day: "numeric" }).toLowerCase()} · {clock(now, d.hour12)}
            {d.hour12 && ampm(now).toLowerCase()}
          </div>
        </div>
      );
  }
};

export default DesktopClock;
