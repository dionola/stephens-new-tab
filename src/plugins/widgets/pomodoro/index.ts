import { Config } from "../../types";
import Pomodoro from "./Pomodoro";
import PomodoroSettings from "./PomodoroSettings";

const config: Config = {
  key: "widget/pomodoro",
  name: "Pomodoro Timer",
  description: "Focus sessions and breaks, with optional site blocking.",
  dashboardComponent: Pomodoro,
  settingsComponent: PomodoroSettings,
};

export default config;
