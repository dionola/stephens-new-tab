import { lazy } from "react";
import { Config } from "../../types";

const Pomodoro = lazy(() => import("./Pomodoro"));
const PomodoroSettings = lazy(() => import("./PomodoroSettings"));

const config: Config = {
  key: "widget/pomodoro",
  name: "Pomodoro Timer",
  description: "Focus sessions and breaks, with optional site blocking.",
  dashboardComponent: Pomodoro,
  settingsComponent: PomodoroSettings,
};

export default config;
