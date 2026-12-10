import css from "./css";
import github from "./github";
import greeting from "./greeting";
import ipInfo from "./ipInfo";
import js from "./js";
import links from "./links";
import literatureClock from "./literatureClock";
import message from "./message";
import nba from "./nba";
import notes from "./notes";
import quote from "./quote";
import search from "./search";
import time from "./time";
import todo from "./todo";
import weather from "./weather";
import workHours from "./workHours";
import joke from "./joke";
import dailyFocus from "./dailyFocus";
import focusMode from "./focusMode";
import pomodoro from "./pomodoro";
import spotify from "./spotify";
import reminders from "./reminders";
import appleNotes from "./appleNotes";
import calendar from "./calendar";
import claude from "./claude";
import desktopClock from "./desktopClock";
import srs from "./srs";
import steps from "./steps";
import mantra from "./mantra";
import countdown from "./countdown";
import percentClock from "./percentClock";
import worldClocks from "./worldClocks";
import habits from "./habits";
import breathe from "./breathe";

export const widgetConfigs = [
  css,
  github,
  greeting,
  ipInfo,
  links,
  literatureClock,
  message,
  nba,
  notes,
  quote,
  search,
  time,
  todo,
  weather,
  workHours,
  joke,
  dailyFocus,
  focusMode,
  pomodoro,
  spotify,
  reminders,
  appleNotes,
  calendar,
  claude,
  desktopClock,
  srs,
  steps,
  mantra,
  countdown,
  percentClock,
  worldClocks,
  habits,
  breathe,
];

if (BUILD_TARGET === "web") {
  widgetConfigs.push(js);
}

widgetConfigs.sort((a, b) => a.name.localeCompare(b.name));
