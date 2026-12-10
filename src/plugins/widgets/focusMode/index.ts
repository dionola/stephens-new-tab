import { lazy } from "react";
import { Config } from "../../types";

const FocusMode = lazy(() => import("./FocusMode"));
const FocusModeSettings = lazy(() => import("./FocusModeSettings"));

const config: Config = {
  key: "widget/focus-mode",
  name: "Focus Mode",
  description: "Distraction-free session with soundscapes and an optional site blocker.",
  dashboardComponent: FocusMode,
  settingsComponent: FocusModeSettings,
};

export default config;
