import { Config } from "../../types";
import FocusMode from "./FocusMode";
import FocusModeSettings from "./FocusModeSettings";

const config: Config = {
  key: "widget/focus-mode",
  name: "Focus Mode",
  description: "Distraction-free session with soundscapes and an optional site blocker.",
  dashboardComponent: FocusMode,
  settingsComponent: FocusModeSettings,
};

export default config;
